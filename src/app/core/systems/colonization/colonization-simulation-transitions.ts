import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationSimulationEvent,
  PlanetColonizationState, RegionProjection,
} from '@app/core/models';
import { calculatePlanetOutput } from './colonization-output';
import { findRegionProjection, type ActiveProjectionContext } from './colonization-projection';

export function collectWorldTransitions(previous: PlanetColonizationState,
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

export function recordEvent(event: ColonizationSimulationEvent, completedIds: Set<string>,
  events: ColonizationSimulationEvent[]): void {
  if (completedIds.has(event.transitionId)) return;
  completedIds.add(event.transitionId);
  events.push(event);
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
    recordEvent({ kind: 'regional_projection', transitionId: `projection:${region.id}:${phaseId}`,
      planetId, regionId: region.id, regionName: region.displayName, previousPhaseId,
      currentPhaseId: phaseId }, completedIds, events);
  }
}

function isMaterialProjectionChange(previous: RegionProjection, current: RegionProjection,
  tuning: ColonizationSharedData): boolean {
  const delta = tuning.regionalEconomy.materialProjectionStarDelta;
  return Math.abs(previous.fertilityStars - current.fertilityStars) >= delta ||
    Math.abs(previous.habitabilityStars - current.habitabilityStars) >= delta ||
    previous.surfaceState !== current.surfaceState;
}

function getProjection(definition: ColonizationPlanetDefinition, regionId: string | null,
  phaseId: string | null, context: ActiveProjectionContext): RegionProjection | undefined {
  if (regionId === null || phaseId === null) return undefined;
  const region = definition.regions.find((item) => item.id === regionId);
  return region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
}
