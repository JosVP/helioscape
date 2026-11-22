import { effect, untracked } from '@angular/core';
import type { EffectRef, Signal } from '@angular/core';

export interface StateTimeline {
  readonly gameYear: Signal<number>;
  readonly timelineRevision: Signal<number>;
  readonly timelineOriginYear: Signal<number>;
}

/** Construct in an injection context. Initial observation and loads are not elapsed work. */
export function timelineYearEffect(
  state: StateTimeline,
  processYear: (year: number) => void,
  reconcileYear?: (year: number) => void,
): EffectRef {
  // Snapshot synchronously: a tick before the first effect flush must not disappear.
  let revision = untracked(state.timelineRevision);
  let lastYear = untracked(state.gameYear);
  return effect(() => {
    const nextRevision = state.timelineRevision();
    const year = state.gameYear();
    untracked(() => {
      if (nextRevision !== revision) {
        revision = nextRevision;
        // Keep ticks between hydration and the next effect flush, including same-year loads.
        lastYear = state.timelineOriginYear();
      }
      reconcileYear?.(year);
      while (lastYear < year) {
        lastYear += 1;
        processYear(lastYear);
      }
    });
  });
}