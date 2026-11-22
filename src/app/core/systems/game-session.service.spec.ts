// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { flushSession, setupSession } from './game-session.spec-fixtures';

describe('session startup and persistence feedback', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('starts a complete runtime with an unsaved warning when the initial write fails', async () => {
    const context = setupSession();
    context.enterGame.mockResolvedValue(false);
    await context.session.enter('3');
    expect(context.session.ready()).toBe(true);
    expect(context.session.error()).toContain('without a saved timeline');
    expect(context.start).toHaveBeenCalledOnce();
    await context.session.retry();
    expect(context.save).toHaveBeenCalledWith(3);
    expect(context.session.error()).toBeNull();
    expect(context.enterGame).toHaveBeenCalledOnce(); // Retry saves, never resets the new campaign.
  });

  it('retains the warning when retry also fails or rejects', async () => {
    const context = setupSession();
    context.enterGame.mockResolvedValue(false);
    await context.session.enter('3');
    context.save.mockResolvedValue(false);
    await context.session.retry();
    expect(context.session.error()).toContain('cannot save');
    context.save.mockRejectedValue(new Error('storage'));
    await context.session.retry();
    expect(context.session.error()).toContain('cannot save');
    expect(context.session.busy()).toBe(false);
  });

  it('does not render gameplay or run the clock after a partial startup exception', async () => {
    const context = setupSession();
    context.enterGame.mockRejectedValueOnce(new Error('initialization'));
    await context.session.enter('2');
    expect(context.session.ready()).toBe(false);
    expect(context.session.error()).toContain('cannot begin');
    expect(context.start).not.toHaveBeenCalled();
    context.year.set(2100);
    await flushSession();
    expect(context.autosave).not.toHaveBeenCalled();
    await context.session.retry();
    expect(context.enterGame).toHaveBeenLastCalledWith('2');
    expect(context.session.ready()).toBe(true);
    expect(context.start).toHaveBeenCalledOnce();
  });

  it('blocks duplicate startup while awaiting the initial save', async () => {
    const context = setupSession();
    let finish: ((saved: boolean) => void) | undefined;
    context.enterGame.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const pending = context.session.enter('1');
    await context.session.enter('2');
    expect(context.enterGame).toHaveBeenCalledOnce();
    expect(context.session.ready()).toBe(false);
    finish?.(false);
    await pending;
    expect(context.session.error()).toContain('without a saved timeline');
  });

  it('cannot start the singleton loop when startup resolves after shell destruction', async () => {
    const context = setupSession();
    let finish: ((saved: boolean) => void) | undefined;
    context.enterGame.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const pending = context.session.enter('1');
    TestBed.resetTestingModule();
    finish?.(true);
    await pending;
    expect(context.start).not.toHaveBeenCalled();
    expect(context.stop).toHaveBeenCalledOnce();
  });
});