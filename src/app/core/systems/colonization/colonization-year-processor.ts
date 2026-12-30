import type {
  ColonizationPlanetDefinition, ColonizationSimulationEvent, ColonizationState, CultureEventEntry,
  EuropaState, PlanetState, PlanetTerraformingState,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { DebugService } from '@app/core/services/debug.service';
import type { EventBusService } from '@app/core/services/event-bus.service';
import type { ResourceStore } from '@app/core/models';
import type { ColonizationAnnualEconomyResult } from '../../models/colonization-annual-economy.model';
import { advanceVenusTransitions } from '@app/core/services/game-state/venus-transition-state.reducer';
import { emitColonizationEvent, getColonizationCultureRequest } from './colonization-event-dispatch';
import { advanceColonizationHistory } from './colonization-history';
import { getActiveProjectionContext } from './colonization-projection';
import { advancePlanetColonization } from './colonization-simulation';
import { grantAnnualEarthSettlers, grantInitialEarthSettlers } from './colonization-settler-pool';
import { evaluateColonizationUnlock } from './colonization-unlock';
import { buildColonizationAnnualInput } from './colonization-annual-input';
import type { ColonizationAnnualInput } from './colonization-annual-input';
import { settleColonizationAnnualEconomy } from './colonization-annual-economy';
import { nextChemicalDeparture } from './earth-settler-transit-schedule';

export interface ColonizationYearGameState {
  readonly colonization: () => ColonizationState;
  readonly timelineRevision: () => number;
  readonly mercuryResources: () => ResourceStore;
  readonly mercuryAvailableResources: () => ResourceStore;
  readonly planets: () => Readonly<Record<string, PlanetState>>;
  setColonizationState(state: ColonizationState): void;
  setCrossPlanetFlag(planetId: string, flag: string): void;
  commitColonizationAnnualSettlement(input: ColonizationAnnualInput,
    result: ColonizationAnnualEconomyResult): boolean;
  launchSettlerTransport(id: string, year: number, mode: 'chemical' | 'fusion'): boolean;
  recordColonizationWithCulture(state: ColonizationState, entries: readonly CultureEventEntry[]): void;
}

interface UnlockReconciliation {
  readonly state: ColonizationState;
  readonly events: ColonizationSimulationEvent[];
}

function getUnlockReconciliation(state: ColonizationState, data: DataService, debug: DebugService,
  year: number, terraforming: Record<string, PlanetTerraformingState>, europa: EuropaState,
  completedTechs: readonly string[]): UnlockReconciliation {
  let next = state;
  let earthSettlerPool = state.earthSettlerPool;
  const events: ColonizationSimulationEvent[] = [];
  for (const definition of data.getAllColonizationPlanets()) {
    const current = next[definition.planetId];
    if (!current) continue;
    const tf = terraforming[definition.planetId];
    const phaseId = tf?.currentPhaseId ?? null;
    const evaluation = evaluateColonizationUnlock(definition,
      { year, terraforming: tf, europa, completedTechs }, debug.enableColonization());
    const justUnlocked = !current.isUnlocked && evaluation.isUnlocked;
    const unlockedSettlementTypes = [...new Set([
      ...current.unlockedSettlementTypes, ...evaluation.settlementTypes,
    ])];
    const addedSettlementType = unlockedSettlementTypes.length !== current.unlockedSettlementTypes.length;
    if (!justUnlocked && !addedSettlementType) continue;
    const firstGrant = earthSettlerPool.firstUnlockYear === null;
    if (justUnlocked && firstGrant) earthSettlerPool = grantInitialEarthSettlers(earthSettlerPool, year,
      data.getColonizationShared().settlerPool);
    const completedTransitionIds = justUnlocked
      ? [...current.completedTransitionIds, `settlers:${definition.planetId}:unlock:${year}`]
      : current.completedTransitionIds;
    const withUnlock = { ...current, isUnlocked: true,
      lastProjectionPhaseId: phaseId,
      completedTransitionIds,
      unlockedByPolicyId: current.unlockedByPolicyId ?? evaluation.policy?.id ?? null,
      unlockedSettlementTypes };
    next = { ...next, [definition.planetId]: withUnlock };
  }
  const resolvedState = next === state && earthSettlerPool === state.earthSettlerPool
    ? state : { ...next, earthSettlerPool };
  return { state: resolvedState, events };
}

function getCultureEntries(events: readonly ColonizationSimulationEvent[], data: DataService,
  year: number): CultureEventEntry[] {
  return events.flatMap(event => {
    const request = getColonizationCultureRequest(event);
    if (!request || !data.getCultureEvent(request.eventId)) return [];
    return [{ ...request, queuedAtYear: event.kind === 'colonization_history' ? event.year : year,
      priority: request.priority ?? false, wasInterrupted: false }];
  });
}

function emitEvents(events: readonly ColonizationSimulationEvent[], eventBus: EventBusService,
  gameState: ColonizationYearGameState, revision: number): void {
  for (const event of events) {
    if (gameState.timelineRevision() !== revision) break;
    emitColonizationEvent(eventBus, event, () => gameState.timelineRevision() === revision);
  }
}

export function reconcileColonizationUnlocks(gameState: ColonizationYearGameState, data: DataService,
  debug: DebugService, eventBus: EventBusService, year: number,
  terraforming: Record<string, PlanetTerraformingState>, europa: EuropaState,
  completedTechs: readonly string[]): void {
  const current = gameState.colonization();
  if (!current.mars && !current.venus) return;
  const result = getUnlockReconciliation(current, data, debug, year, terraforming, europa, completedTechs);
  if (result.state === current) return;
  const revision = gameState.timelineRevision();
  gameState.recordColonizationWithCulture(result.state, getCultureEntries(result.events, data, year));
  emitEvents(result.events, eventBus, gameState, revision);
}

export function processColonizationYear(gameState: ColonizationYearGameState, data: DataService,
  debug: DebugService, eventBus: EventBusService, year: number,
  terraforming: Record<string, PlanetTerraformingState>, europa: EuropaState,
  completedTechs: readonly string[]): void {
  const currentState = gameState.colonization();
  if (!currentState.mars && !currentState.venus) return;
  const unlocks = getUnlockReconciliation(currentState, data, debug, year, terraforming, europa,
    completedTechs);
  if (unlocks.state !== currentState) gameState.setColonizationState(unlocks.state);
  const annualBasis = gameState.colonization();
  const fusionTransportReady = data.getTransportUnlockNodeIds('fusion')
    .some((techId) => completedTechs.includes(techId));
  const annualInput = buildColonizationAnnualInput(annualBasis, year, data, terraforming,
    gameState.mercuryResources(), gameState.mercuryAvailableResources(), fusionTransportReady,
    { planets: gameState.planets(), venusImpactComplete: europa.impacted }, completedTechs);
  if (!annualInput) throw new Error(`Colonization annual inputs unavailable in year ${year}`);
  const annualResult = settleColonizationAnnualEconomy(annualInput.query);
  if (!gameState.commitColonizationAnnualSettlement(annualInput, annualResult)) {
    throw new Error(`Colonization annual settlement became stale in year ${year}`);
  }
  if (!fusionTransportReady) {
    for (const allocation of gameState.colonization().earthSettlerPool.allocations) {
      const current = gameState.colonization();
      const departure = nextChemicalDeparture(allocation.target.planetId,
        Math.max(current[allocation.target.planetId].lastSimulatedYear, allocation.createdYear), year);
      if (departure !== null) gameState.launchSettlerTransport(allocation.id, departure, 'chemical');
    }
  }
  const settledState = gameState.colonization();
  let next = { ...settledState, earthSettlerPool: grantAnnualEarthSettlers(
    settledState.earthSettlerPool, year, data.getColonizationShared().settlerPool) };
  const events: ColonizationSimulationEvent[] = [...unlocks.events];
  const tuning = data.getColonizationShared();
  for (const definition of data.getAllColonizationPlanets()) {
    const current = settledState[definition.planetId];
    const unlocked = next[definition.planetId];
    if (!current || !unlocked) continue;
    const tf = terraforming[definition.planetId];
    const phaseId = tf?.currentPhaseId ?? null;
    const projectionContext = getActiveProjectionContext(tf);
    const result = advancePlanetColonization(unlocked, year, definition, tuning, phaseId,
      tf?.phaseStartYear, projectionContext, fusionTransportReady, next.earthSettlerPool,
      data.getColonizationContractDefinitions().terminator?.definition);
    next = { ...next, [definition.planetId]: result.state,
      earthSettlerPool: result.earthSettlerPool };
    if (definition.planetId === 'venus' && Object.values(result.state.settlements)
      .some(settlement => settlement.kind === 'cloud' && !Object.hasOwn(current.settlements, settlement.id))) {
      gameState.setCrossPlanetFlag('venus', 'venus_first_cloud_settlement');
    }
    if (definition.planetId === 'venus') next = advanceVenusTransitions(next, year);
    const history = advanceColonizationHistory(current, next[definition.planetId], year,
      definition, tuning, phaseId, projectionContext);
    next = { ...next, [definition.planetId]: history.state };
    events.push(...result.events, ...history.events);
  }
  const entries = getCultureEntries(events, data, year);
  const revision = gameState.timelineRevision();
  gameState.recordColonizationWithCulture(next, entries);
  emitEvents(events, eventBus, gameState, revision);
}
