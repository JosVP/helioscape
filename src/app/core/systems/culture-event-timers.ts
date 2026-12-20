import type { DestroyRef } from '@angular/core';
import type { GameLoopService } from '@app/core/services/game-loop.service';

export type CultureEventTimerKey = string;

export class CultureEventTimers {
  private readonly timers = new Map<CultureEventTimerKey, () => void>();

  constructor(destroyRef: DestroyRef, private readonly loop: () => GameLoopService | null,
    private readonly revision: () => number) {
    destroyRef.onDestroy(() => this.clearAll());
  }

  schedule(key: CultureEventTimerKey, callback: () => void, delayMs: number): void {
    this.clear(key);
    const revision = this.revision();
    const cancel = this.loop()?.scheduleRealTimeTask(delayMs, () => {
      this.timers.delete(key);
      if (this.revision() === revision) callback();
    });
    if (cancel) this.timers.set(key, cancel);
  }

  clear(key: CultureEventTimerKey): void {
    const timer = this.timers.get(key);
    if (timer === undefined) return;
    timer();
    this.timers.delete(key);
  }

  has(key: CultureEventTimerKey): boolean { return this.timers.has(key); }

  clearAll(): void {
    for (const cancel of this.timers.values()) cancel();
    this.timers.clear();
  }
}
