import { effect, untracked } from '@angular/core';
import type { EffectRef } from '@angular/core';
import type { StateTimeline } from '@app/core/services/game-state/timeline-year-effect';

/** Injection-context watcher: reconcile only the observed origin, then retained elapsed years. */
export function mercuryBuildTimelineEffect(
  state: StateTimeline,
  processYear: (year: number) => void,
  reconcileArrivals: (year: number) => void,
): EffectRef {
  let revision = untracked(state.timelineRevision);
  let lastYear = untracked(state.gameYear);
  let reconcileOrigin = true;
  return effect(() => {
    const nextRevision = state.timelineRevision();
    const year = state.gameYear();
    untracked(() => {
      if (nextRevision !== revision) {
        revision = nextRevision;
        lastYear = state.timelineOriginYear();
        reconcileOrigin = true;
      }
      if (reconcileOrigin) {
        reconcileOrigin = false;
        reconcileArrivals(lastYear);
        if (state.timelineRevision() !== nextRevision) return;
      }
      while (lastYear < year) {
        lastYear += 1;
        processYear(lastYear);
        if (state.timelineRevision() !== nextRevision) return;
      }
    });
  });
}