// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { flushSession, setupSession } from './game-session.spec-fixtures';

describe('session-owned periodic autosave', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('saves at elapsed-year intervals, including skipped years, not at construction', async () => {
    const context = setupSession();
    await flushSession();
    expect(context.autosave).not.toHaveBeenCalled();
    await context.session.enter(null);
    await flushSession();
    context.year.set(2049);
    await flushSession();
    expect(context.autosave).not.toHaveBeenCalled();
    context.year.set(2050);
    await flushSession();
    expect(context.autosave).toHaveBeenCalledOnce();
    context.year.set(2075);
    await flushSession();
    expect(context.autosave).toHaveBeenCalledTimes(2);
    expect(context.save).not.toHaveBeenCalled();
  });

  it('honors off and live interval changes without new timers', async () => {
    const context = setupSession();
    await context.session.enter(null);
    context.interval.set(0);
    context.year.set(2090);
    await flushSession();
    expect(context.autosave).not.toHaveBeenCalled();
    context.interval.set(5);
    await flushSession();
    context.year.set(2095);
    await flushSession();
    expect(context.autosave).toHaveBeenCalledOnce();
  });

  it('rebases on forward/backward loads instead of immediately overwriting autosave', async () => {
    const context = setupSession();
    await context.session.enter(null);
    await flushSession();
    for (const year of [2200, 2040]) {
      context.year.set(year);
      context.revision.update((value) => value + 1);
      await flushSession();
      expect(context.autosave).not.toHaveBeenCalled();
    }
    context.year.set(2050);
    await flushSession();
    expect(context.autosave).toHaveBeenCalledOnce();
  });

  it('does not overlap slow writes and reports failure with manual retry', async () => {
    const context = setupSession();
    let finish: ((saved: boolean) => void) | undefined;
    context.autosave.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    await context.session.enter(null);
    await flushSession();
    context.year.set(2050);
    await flushSession();
    context.year.set(2060);
    await flushSession();
    expect(context.autosave).toHaveBeenCalledOnce();
    finish?.(false);
    await flushSession();
    expect(context.session.error()).toContain('cannot save');
    await context.session.retry();
    expect(context.save).toHaveBeenCalledWith(3);
    expect(context.session.error()).toBeNull();
  });

  it('ignores stale write feedback after loading a different timeline', async () => {
    const context = setupSession();
    let finish: ((saved: boolean) => void) | undefined;
    context.autosave.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    await context.session.enter(null);
    context.year.set(2050);
    await flushSession();
    context.revision.update((value) => value + 1);
    await flushSession();
    finish?.(false);
    await flushSession();
    expect(context.session.error()).toBeNull();
  });

  it('stops reacting when the shell is destroyed and rebases in the next session', async () => {
    const context = setupSession();
    await context.session.enter(null);
    await flushSession();
    TestBed.resetTestingModule();
    context.year.set(2100);
    await Promise.resolve();
    expect(context.autosave).not.toHaveBeenCalled();
    expect(context.stop).toHaveBeenCalledOnce();
    const next = setupSession();
    next.year.set(2100);
    await next.session.enter(null);
    await flushSession();
    expect(next.autosave).not.toHaveBeenCalled();
  });

  it('clears a previous timeline warning when loading another save', async () => {
    const context = setupSession();
    context.enterGame.mockResolvedValue(false);
    await context.session.enter('3');
    expect(context.session.error()).not.toBeNull();
    context.revision.update((value) => value + 1);
    await flushSession();
    expect(context.session.error()).toBeNull();
    expect(context.autosave).not.toHaveBeenCalled();
  });
});