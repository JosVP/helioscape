import type { DestroyRef } from '@angular/core';

export type CultureEventTimerKey = 'queue' | 'resume' | 'venus-window';

export class CultureEventTimers {
  private readonly timers = new Map<CultureEventTimerKey, ReturnType<typeof setTimeout>>();

  constructor(destroyRef: DestroyRef) {
    destroyRef.onDestroy(() => this.destroy());
  }

  schedule(key: CultureEventTimerKey, callback: () => void, delayMs: number): void {
    this.clear(key);
    const timer = setTimeout(() => {
      this.timers.delete(key);
      callback();
    }, delayMs);
    this.timers.set(key, timer);
  }

  clear(key: CultureEventTimerKey): void {
    const timer = this.timers.get(key);
    if (timer === undefined) return;
    clearTimeout(timer);
    this.timers.delete(key);
  }

  private destroy(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }
}
