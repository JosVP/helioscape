import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mercuryBuildTimelineEffect } from './mercury-build-timeline';

afterEach(() => TestBed.resetTestingModule());

function setup() {
  const gameYear = signal(2033);
  const timelineRevision = signal(0);
  const timelineOriginYear = signal(2033);
  const unrelated = signal(0);
  const calls: string[] = [];
  const process = vi.fn((year: number) => { unrelated(); calls.push(`process:${year}`); });
  const reconcile = vi.fn((year: number) => { unrelated(); calls.push(`arrivals:${year}`); });
  const ref = TestBed.runInInjectionContext(() => mercuryBuildTimelineEffect(
    { gameYear, timelineRevision, timelineOriginYear }, process, reconcile));
  function load(origin: number, ticks = 0): void {
    timelineOriginYear.set(origin);
    gameYear.set(origin + ticks);
    timelineRevision.update(value => value + 1);
  }
  return { gameYear, timelineOriginYear, unrelated, calls, process, reconcile, ref, load };
}

describe('Mercury origin-only timeline driver', () => {
  it('captures the constructor year and reconciles it before a retained first tick', () => {
    const test = setup();
    test.gameYear.set(2035);
    TestBed.tick();
    expect(test.calls).toEqual(['arrivals:2033', 'process:2034', 'process:2035']);
  });

  it('initial observation and same-year loads only reconcile arrivals', () => {
    const test = setup();
    TestBed.tick();
    test.load(2033);
    TestBed.tick();
    expect(test.process).not.toHaveBeenCalled();
    expect(test.calls).toEqual(['arrivals:2033', 'arrivals:2033']);
  });

  it('rebases older, same and newer revisions before retained ticks', () => {
    const test = setup();
    TestBed.tick();
    for (const origin of [2030, 2030, 2050]) {
      test.calls.length = 0;
      test.load(origin, 2);
      TestBed.tick();
      expect(test.calls).toEqual([
        `arrivals:${origin}`, `process:${origin + 1}`, `process:${origin + 2}`,
      ]);
    }
  });

  it('uses a replacement origin even when hydration precedes the first flush', () => {
    const test = setup();
    test.load(2040, 1);
    TestBed.tick();
    expect(test.calls).toEqual(['arrivals:2040', 'process:2041']);
  });

  it('does not reconcile the final year or replay on repeated flushes', () => {
    const test = setup();
    TestBed.tick();
    test.calls.length = 0;
    test.gameYear.set(2036);
    TestBed.tick();
    TestBed.tick();
    expect(test.calls).toEqual(['process:2034', 'process:2035', 'process:2036']);
    expect(test.reconcile).toHaveBeenCalledExactlyOnceWith(2033);
  });

  it('tracks only year/revision, not origin changes or callback signal reads', () => {
    const test = setup();
    TestBed.tick();
    test.unrelated.set(1);
    test.timelineOriginYear.set(2020);
    TestBed.tick();
    expect(test.calls).toEqual(['arrivals:2033']);
  });

  for (const callback of ['origin', 'annual']) {
    it(`aborts stale years after ${callback} callback load and resumes latest cursor`, () => {
      const test = setup();
      if (callback === 'origin') test.reconcile.mockImplementationOnce(year => {
        test.calls.push(`arrivals:${year}`);
        test.load(2050, 1);
      });
      else test.process.mockImplementationOnce(year => {
        test.calls.push(`process:${year}`);
        test.load(2050, 1);
      });
      test.gameYear.set(2035);
      TestBed.tick();
      expect(test.calls).toEqual([
        'arrivals:2033', ...(callback === 'annual' ? ['process:2034'] : []),
        'arrivals:2050', 'process:2051',
      ]);
      test.calls.length = 0;
      test.gameYear.set(2052);
      TestBed.tick();
      expect(test.calls).toEqual(['process:2052']);
    });
  }

  it('destroys explicitly without processing pending years', () => {
    const test = setup();
    TestBed.tick();
    test.gameYear.set(2034);
    test.ref.destroy();
    TestBed.tick();
    expect(test.process).not.toHaveBeenCalled();
  });

  it('automatically destroys with its injection context', () => {
    const test = setup();
    TestBed.tick();
    TestBed.resetTestingModule();
    test.gameYear.set(2034);
    TestBed.tick();
    expect(test.calls).toEqual(['arrivals:2033']);
  });
});