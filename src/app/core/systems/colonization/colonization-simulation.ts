import type {
  ColonizationCommitment, ColonizationPlanetDefinition, ColonizationSharedData,
  ColonizationSimulationEvent, PlanetColonizationState, RegionProjection,
  SettlementState,
} from '@app/core/models';
import { getDevelopmentStage, getSettlementPopulationAtYear } from './colonization-growth';
import { calculatePlanetOutput } from './colonization-output';
import { DEFAULT_PROJECTION_CONTEXT, findRegionProjection,
  type ActiveProjectionContext } from './colonization-projection';
import { adaptSubmergedMarsSettlements } from './colonization-inundation';
import { addColonizationResources } from './colonization-resources';

export interface ColonizationAdvanceResult {
  readonly state: PlanetColonizationState;
  readonly events: readonly ColonizationSimulationEvent[];
}

export function advancePlanetColonization(state: PlanetColonizationState, targetYear: number,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  currentPhaseId: string | null, currentPhaseStartYear?: number,
  projectionContext: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT): ColonizationAdvanceResult {
  if (targetYear < state.lastSimulatedYear) return { state, events: [] };
  let settlements = { ...state.settlements };
  let availableSettlers = state.availableSettlers;
  let lastSettlerGrantYear = state.lastSettlerGrantYear;
  const completedIds = new Set(state.completedTransitionIds);
  const events: ColonizationSimulationEvent[] = [];
  const due = state.commitments.filter((item) => item.completionYear <= targetYear)
    .slice().sort((a, b) => a.completionYear - b.completionYear || a.id.localeCompare(b.id));
  const grantYears = getSettlerGrantYears(state, targetYear, tuning);
  const phaseChanged = state.lastProjectionPhaseId !== null && currentPhaseId !== null &&
    state.lastProjectionPhaseId !== currentPhaseId;
  const phaseBoundary = phaseChanged ? Math.min(targetYear, Math.max(state.lastSimulatedYear,
    currentPhaseStartYear ?? state.lastSimulatedYear)) : null;
  const years = [...new Set([...due.map((item) => item.completionYear), ...grantYears,
    ...(phaseBoundary === null ? [] : [phaseBoundary]), targetYear])]
    .sort((left, right) => left - right);

  for (const year of years) {
    const growthPhaseId = phaseBoundary !== null && year <= phaseBoundary
      ? state.lastProjectionPhaseId : currentPhaseId;
    settlements = growSettlements(settlements, year, definition, tuning, growthPhaseId,
      projectionContext);
    for (const commitment of due.filter((item) => item.completionYear === year)) {
      const previousStage = settlements[commitment.settlementId]?.developmentStage;
      settlements = applyCommitment(settlements, commitment, definition, tuning);
      const settlement = settlements[commitment.settlementId];
      if (commitment.kind === 'development' && settlement &&
          settlement.developmentStage !== previousStage) {
        recordEvent({ kind: 'development_threshold',
          transitionId: `development:${settlement.id}:${settlement.developmentStage}`,
          planetId: state.planetId, settlementId: settlement.id, settlementName: settlement.name,
          stage: settlement.developmentStage }, completedIds, events);
      }
    }
    if (grantYears.includes(year)) {
      availableSettlers += tuning.settlerCadence.settlersPerCadence;
      lastSettlerGrantYear = year;
      recordEvent({ kind: 'settlers_available', transitionId: `settlers:${state.planetId}:${year}`,
        planetId: state.planetId, amount: tuning.settlerCadence.settlersPerCadence,
        availableSettlers, grantYear: year }, completedIds, events);
    }
    if (year === phaseBoundary) settlements = reanchorSettlements(settlements, year);
  }

  settlements = adaptSubmergedMarsSettlements(settlements, definition, currentPhaseId,
    projectionContext);

  const dueIds = new Set(due.map((item) => item.id));
  let next: PlanetColonizationState = { ...state, settlements, availableSettlers,
    commitments: state.commitments.filter((item) => !dueIds.has(item.id)),
    lastSimulatedYear: targetYear, lastSettlerGrantYear,
    lastProjectionPhaseId: currentPhaseId, completedTransitionIds: [...completedIds].sort() };
  collectWorldTransitions(state, next, definition, tuning, currentPhaseId, completedIds, events,
    projectionContext);
  next = { ...next, completedTransitionIds: [...completedIds].sort() };
  return { state: next, events };
}

function reanchorSettlements(settlements: Readonly<Record<string, SettlementState>>,
  year: number): Record<string, SettlementState> {
  return Object.fromEntries(Object.values(settlements).map((settlement) => [settlement.id,
    { ...settlement, growthAnchorPopulation: settlement.population, growthAnchorYear: year }]));
}

function getSettlerGrantYears(state: PlanetColonizationState, targetYear: number,
  tuning: ColonizationSharedData): number[] {
  if (!state.isUnlocked) return [];
  const years: number[] = [];
  for (let year = state.lastSettlerGrantYear + tuning.settlerCadence.cadenceYears;
       year <= targetYear; year += tuning.settlerCadence.cadenceYears) years.push(year);
  return years;
}

function growSettlements(settlements: Readonly<Record<string, SettlementState>>, year: number,
  definition: ColonizationPlanetDefinition, tuning: ColonizationSharedData,
  phaseId: string | null, context: ActiveProjectionContext): Record<string, SettlementState> {
  return Object.fromEntries(Object.values(settlements).map((settlement) => {
    const population = getSettlementPopulationAtYear(settlement, year,
      getProjection(definition, settlement.regionId, phaseId, context), tuning);
    return [settlement.id, { ...settlement, population,
      developmentStage: getDevelopmentStage(population,
        settlement.completedDevelopmentInvestments, tuning.developmentStages) }];
  }));
}

function applyCommitment(settlements: Record<string, SettlementState>,
  commitment: ColonizationCommitment, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData): Record<string, SettlementState> {
  if (commitment.kind === 'founding') {
    if (settlements[commitment.settlementId] || (commitment.regionId !== null &&
        !definition.regions.some((region) => region.id === commitment.regionId))) return settlements;
    const settlement: SettlementState = {
      id: commitment.settlementId, name: commitment.settlementName, planetId: commitment.planetId,
      regionId: commitment.regionId, plannedRegionId: null, type: commitment.settlementType,
      foundedYear: commitment.completionYear, population: commitment.settlersCommitted,
      growthAnchorPopulation: commitment.settlersCommitted, growthAnchorYear: commitment.completionYear,
      developmentStage: 'pioneer', completedDevelopmentInvestments: 0,
      investedMercuryResources: commitment.mercuryCost,
      isCapital: Object.keys(settlements).length === 0,
      cloudCityState: commitment.settlementType === 'cloud' ? 'natural_buoyancy' : null,
      transitionState: null,
    };
    return { ...settlements, [settlement.id]: settlement };
  }
  const current = settlements[commitment.settlementId];
  const target = tuning.developmentStages.find((stage) => stage.id === commitment.targetStage);
  if (!current || !target) return settlements;
  const population = current.population + commitment.settlersCommitted;
  const completedDevelopmentInvestments = Math.max(current.completedDevelopmentInvestments,
    target.minimumCompletedInvestments);
  return { ...settlements, [current.id]: { ...current, population,
    growthAnchorPopulation: population, growthAnchorYear: commitment.completionYear,
    completedDevelopmentInvestments,
    developmentStage: getDevelopmentStage(population, completedDevelopmentInvestments,
      tuning.developmentStages),
    investedMercuryResources: addColonizationResources(current.investedMercuryResources,
      commitment.mercuryCost) } };
}

function collectWorldTransitions(previous: PlanetColonizationState,
  next: PlanetColonizationState, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null, completedIds: Set<string>,
  events: ColonizationSimulationEvent[], context: ActiveProjectionContext): void {
  const occupied = new Set(Object.values(next.settlements).map((item) => item.regionId));
  const established = new Set(Object.values(next.settlements)
    .filter((item) => item.developmentStage !== 'pioneer').map((item) => item.regionId));
  for (const region of definition.regions) {
    const adjacent = region.neighborRegionIds.some((id) => established.has(id));
    if (adjacent && !occupied.has(region.id)) recordEvent({ kind: 'adjacent_region',
      transitionId: `adjacent:${region.id}`, planetId: next.planetId,
      regionId: region.id, regionName: region.displayName }, completedIds, events);
  }
  collectProjectionTransitions(previous.lastProjectionPhaseId, phaseId,
    next.planetId, definition, tuning, completedIds, events, context);
  const output = calculatePlanetOutput(next, definition, tuning, phaseId, context);
  for (const threshold of tuning.regionalEconomy.selfSufficiencyMilestones) {
    if (output.selfSufficiency >= threshold) recordEvent({ kind: 'self_sufficiency',
      transitionId: `self-sufficiency:${next.planetId}:${threshold}`, planetId: next.planetId,
      threshold, selfSufficiency: output.selfSufficiency }, completedIds, events);
  }
}

function collectProjectionTransitions(previousPhaseId: string | null, phaseId: string | null,
  planetId: PlanetColonizationState['planetId'], definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, completedIds: Set<string>,
  events: ColonizationSimulationEvent[], context: ActiveProjectionContext): void {
  if (previousPhaseId === null || phaseId === null || previousPhaseId === phaseId) return;
  for (const region of definition.regions) {
    const previous = getProjection(definition, region.id, previousPhaseId, context);
    const current = getProjection(definition, region.id, phaseId, context);
    if (!previous || !current || !isMaterialProjectionChange(previous, current, tuning)) continue;
    recordEvent({ kind: 'regional_projection',
      transitionId: `projection:${region.id}:${phaseId}`, planetId, regionId: region.id,
      regionName: region.displayName, previousPhaseId, currentPhaseId: phaseId }, completedIds, events);
  }
}

function isMaterialProjectionChange(previous: RegionProjection, current: RegionProjection,
  tuning: ColonizationSharedData): boolean {
  const delta = tuning.regionalEconomy.materialProjectionStarDelta;
  return Math.abs(previous.fertilityStars - current.fertilityStars) >= delta ||
    Math.abs(previous.livabilityStars - current.livabilityStars) >= delta ||
    previous.surfaceState !== current.surfaceState;
}

function recordEvent(event: ColonizationSimulationEvent, completedIds: Set<string>,
  events: ColonizationSimulationEvent[]): void {
  if (completedIds.has(event.transitionId)) return;
  completedIds.add(event.transitionId);
  events.push(event);
}

function getProjection(definition: ColonizationPlanetDefinition, regionId: string | null,
  phaseId: string | null, context: ActiveProjectionContext): RegionProjection | undefined {
  if (regionId === null || phaseId === null) return undefined;
  const region = definition.regions.find((item) => item.id === regionId);
  return region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
}
