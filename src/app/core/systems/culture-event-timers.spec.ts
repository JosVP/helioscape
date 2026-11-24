import type { DestroyRef } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CultureEventTimers } from './culture-event-timers';
import type { GameLoopService } from '@app/core/services/game-loop.service';

function makeTimers(destroyRef: DestroyRef): CultureEventTimers {
  const loop = { scheduleRealTimeTask: (delay: number, callback: () => void) => {
    const timer = setTimeout(callback, delay);
    return () => clearTimeout(timer);
  } } as GameLoopService;
  return new CultureEventTimers(destroyRef, () => loop, () => 0);
}

describe('CultureEventTimers', () => {
  afterEach(() => vi.useRealTimers());

  it('replaces timers with the same key', () => {
    vi.useFakeTimers();
    const first = vi.fn();
    const second = vi.fn();
    const timers = makeTimers(makeDestroyRef().destroyRef);

    timers.schedule('queue', first, 100);
    timers.schedule('queue', second, 100);
    vi.advanceTimersByTime(100);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it('clears pending callbacks when its injector is destroyed', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { destroyRef, destroy } = makeDestroyRef();
    const timers = makeTimers(destroyRef);
    timers.schedule('venus-window', callback, 100);

    destroy();
    vi.advanceTimersByTime(100);

    expect(callback).not.toHaveBeenCalled();
  });
});

function makeDestroyRef(): { destroyRef: DestroyRef; destroy: () => void } {
  let callback: (() => void) | null = null;
  return {
    destroyRef: {
      onDestroy: (nextCallback: () => void): (() => void) => {
        callback = nextCallback;
        return () => { callback = null; };
      },
    } as DestroyRef,
    destroy: () => callback?.(),
  };
}
