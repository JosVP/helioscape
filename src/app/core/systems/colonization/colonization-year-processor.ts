import type {
  ColonizationSimulationEvent, ColonizationState, CultureEventEntry, EuropaState, PlanetTerraformingState,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { DebugService } from '@app/core/services/debug.service';
import type { EventBusService } from '@app/core/services/event-bus.service';
import { advanceVenusTransitions } from '@app/core/services/game-state/venus-transition-state.reducer';
import { emitColonizationEvent, getColonizationCultureRequest } from './colonization-event-dispatch';
import { advanceColonizationHistory } from './colonization-history';
import { getActiveProjectionContext } from './colonization-projection';
import { advancePlanetColonization } from './colonization-simulation';
import { evaluateColonizationUnlock } from './colonization-unlock';

export interface ColonizationYearGameState {
  readonly colonization: () => ColonizationState;
  readonly timelineRevision: () => number;
  setColonizationState(state: ColonizationState): void;
  recordColonizationWithCulture(state: ColonizationState, entries: readonly CultureEventEntry[]): void;
}

export function processColonizationYear(gameState: ColonizationYearGameState, data: DataService,
  debug: DebugService, eventBus: EventBusService, year: number,
  terraforming: Record<string, PlanetTerraformingState>, europa: EuropaState,
  completedTechs: readonly string[]): void {
  let next: ColonizationState = gameState.colonization();
  if (Object.keys(next).length === 0) return;
  const events: ColonizationSimulationEvent[] = [];
  const tuning = data.getColonizationShared();
  const fusionTransportReady = data.getTransportUnlockNodeIds('fusion')
    .some((techId) => completedTechs.includes(techId));
  for (const definition of data.getAllColonizationPlanets()) {
    const current = next[definition.planetId];
    const tf = terraforming[definition.planetId];
    const phaseId = tf?.currentPhaseId ?? null;
    const projectionContext = getActiveProjectionContext(tf);
    const evaluation = evaluateColonizationUnlock(definition,
      { year, terraforming: terraforming[definition.planetId], europa }, debug.enableColonization());
    const justUnlocked = !current.isUnlocked && evaluation.isUnlocked;
    const unlockId = `settlers:${definition.planetId}:unlock:${year}`;
    const withUnlock = { ...current, isUnlocked: current.isUnlocked || evaluation.isUnlocked,
      availableSettlers: current.availableSettlers + (justUnlocked ? definition.startingSettlers : 0),
      lastSettlerGrantYear: justUnlocked ? year : current.lastSettlerGrantYear,
      lastProjectionPhaseId: justUnlocked ? phaseId : current.lastProjectionPhaseId,
      completedTransitionIds: justUnlocked
        ? [...current.completedTransitionIds, unlockId] : current.completedTransitionIds,
      unlockedByPolicyId: current.unlockedByPolicyId ?? evaluation.policy?.id ?? null,
      unlockedSettlementTypes: current.isUnlocked
        ? current.unlockedSettlementTypes : evaluation.policy?.settlementTypes ?? [] };
    if (justUnlocked && definition.startingSettlers > 0) events.push({ kind: 'settlers_available',
      transitionId: unlockId, planetId: definition.planetId, amount: definition.startingSettlers,
      availableSettlers: withUnlock.availableSettlers, grantYear: year });
    const result = advancePlanetColonization(withUnlock, year, definition, tuning, phaseId,
      tf?.phaseStartYear, projectionContext, fusionTransportReady);
    next = { ...next, [definition.planetId]: result.state };
    if (definition.planetId === 'venus') next = advanceVenusTransitions(next, year);
    const history = advanceColonizationHistory(current, next[definition.planetId], year,
      definition, tuning, phaseId, projectionContext);
    next = { ...next, [definition.planetId]: history.state };
    events.push(...result.events, ...history.events);
  }
  const entries: CultureEventEntry[] = events.flatMap(event => {
    const request = getColonizationCultureRequest(event);
    if (!request || !data.getCultureEvent(request.eventId)) return [];
    return [{ ...request, queuedAtYear: event.kind === 'colonization_history' ? event.year : year,
      priority: request.priority ?? false, wasInterrupted: false }];
  });
  const revision = gameState.timelineRevision();
  gameState.recordColonizationWithCulture(next, entries);
  for (const event of events) {
    if (gameState.timelineRevision() !== revision) break;
    emitColonizationEvent(eventBus, event, () => gameState.timelineRevision() === revision);
  }
}
