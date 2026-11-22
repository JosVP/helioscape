import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import type { PlanetTerraformingState, TerraformingPhase } from '@app/core/models';
import { DebugService } from '@app/core/services/debug.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingPhaseEventService } from './terraforming-phase-event.service';
import { TerraformingProgressionService } from './terraforming-progression.service';

interface ScheduledPhase {
  readonly state: PlanetTerraformingState;
  readonly runId: number;
  readonly cancel: () => void;
  deadlineReached: boolean;
}

/** Coordinates transient debug deadlines; the loop alone owns timer metadata. */
@Injectable({ providedIn: 'root' })
export class TerraformingDebugTimingService {
  private readonly gameState = inject(GameStateService);
  private readonly debug = inject(DebugService);
  private readonly loop = inject(GameLoopService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly events = inject(TerraformingPhaseEventService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly tasks = new Map<string, ScheduledPhase>();

  constructor() {
    effect(() => {
      this.gameState.terraforming();
      this.gameState.planetUnlocks();
      this.gameState.isPaused();
      this.debug.oneSecondTerraforming();
      this.loop.runId();
      untracked(() => this.synchronize());
    });
    inject(DestroyRef).onDestroy(() => {
      for (const task of this.tasks.values()) task.cancel();
      this.tasks.clear();
    });
  }

  usesRealTime(planetId: string, phase: TerraformingPhase, state: PlanetTerraformingState): boolean {
    return this.debug.oneSecondTerraforming() && phase.type === 'standard' &&
      this.gameState.isPlanetUnlocked(planetId) &&
      (planetId !== 'venus' || state.venusOpeningDecision !== null) &&
      !state.completedPhaseIds.includes(phase.id) &&
      phase.choices.some((choice) => state.activeChoiceIds.includes(choice.id));
  }

  /** Called synchronously after a choice and reactively for load/reset/replacement. */
  synchronize(): void {
    const states = this.gameState.terraforming();
    const runId = this.loop.runId();
    for (const [planetId, task] of this.tasks) {
      const state = states[planetId];
      const phase = state ? this.lookup.getPhaseData(planetId, state.currentPhaseId) : null;
      if (!state || !phase || runId !== task.runId || !this.samePhase(task.state, state) ||
          !this.usesRealTime(planetId, phase, state)) {
        task.cancel();
        this.tasks.delete(planetId);
      }
    }
    if (runId === null) return;
    for (const [planetId, task] of this.tasks) {
      if (task.deadlineReached) this.complete(planetId, task.state, task.runId);
    }
    for (const [planetId, state] of Object.entries(this.gameState.terraforming())) {
      const phase = this.lookup.getPhaseData(planetId, state.currentPhaseId);
      if (!phase || this.tasks.has(planetId) ||
          !this.usesRealTime(planetId, phase, state)) continue;
      const cancel = this.loop.scheduleRealTimeTask(1000, () => {
        const task = this.tasks.get(planetId);
        if (!task || task.state !== state || task.runId !== runId) return;
        task.deadlineReached = true;
        this.complete(planetId, state, runId);
      });
      this.tasks.set(planetId, { state, runId, cancel, deadlineReached: false });
    }
  }

  private samePhase(previous: PlanetTerraformingState, current: PlanetTerraformingState): boolean {
    // NOTE: hydration replaces this array; ordinary choices, boosts and year ticks retain it.
    // This rebases even a load of the same phase/year without persisting a wall-clock deadline.
    return previous.currentPhaseId === current.currentPhaseId &&
      previous.phaseStartYear === current.phaseStartYear &&
      previous.completedPhaseIds === current.completedPhaseIds;
  }

  private complete(planetId: string, previous: PlanetTerraformingState, runId: number): void {
    const state = this.gameState.terraforming()[planetId];
    const phase = state ? this.lookup.getPhaseData(planetId, state.currentPhaseId) : null;
    if (!state || !phase || this.loop.runId() !== runId || !this.samePhase(previous, state) ||
        !this.usesRealTime(planetId, phase, state)) {
      this.tasks.get(planetId)?.cancel();
      this.tasks.delete(planetId);
      return;
    }
    // A due debug phase never auto-resolves or skips a manual event decision.
    if (state.pendingPhaseEvent?.resolvedResponseId === null || this.gameState.isPaused()) return;
    const hasMandatoryEvent = phase.events.some((event) =>
      event.triggerMode === 'guaranteed' && event.triggerWindowFraction <= 1 &&
      !state.firedPhaseEventIds.includes(event.id) &&
      (event.applicableChoiceIds.includes('all') ||
        event.applicableChoiceIds.some((id) => state.activeChoiceIds.includes(id))));
    if (hasMandatoryEvent) {
      this.events.rollPhaseEvent(planetId, this.gameState.gameYear(), 1);
      return;
    }
    this.tasks.get(planetId)?.cancel();
    this.tasks.delete(planetId);
    this.environment.applyPhase(planetId, phase, state,
      state.phaseStartYear + state.effectivePhaseDuration);
    this.progression.advancePhase(planetId, this.gameState.gameYear());
  }
}