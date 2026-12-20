import type {
  ColonizationPlanetDefinition, ColonizationProjectionTimeline,
  ColonizationRegionDefinition, PhasePathVariant, ProjectionLookupInput,
  PlanetTerraformingState, ProjectionUnavailableReason, RegionProjection,
  RegionProjectionLookup, TerraformingPhase,
} from '@app/core/models';
import { deriveOceanRegionGeography, type OceanGeographyInput } from './colonization-ocean-geography';
import { oceanTraitIdentity } from '../../models/colonization-poc-ocean-traits.validation';

export interface ActiveProjectionContext {
  readonly activeVariant: PhasePathVariant;
  readonly activeChoiceIds: readonly string[];
}

export const DEFAULT_PROJECTION_CONTEXT: ActiveProjectionContext = {
  activeVariant: 'default', activeChoiceIds: [],
};

export function getActiveProjectionContext(
  state: PlanetTerraformingState | undefined): ActiveProjectionContext {
  const activeVariant = state?.venusOpeningDecision === 'europa_impact' ? 'europa_impact'
    : state?.venusOpeningDecision === 'wild' ? 'wild_venus' : 'default';
  return { activeVariant, activeChoiceIds: state?.activeChoiceIds ?? [] };
}

export function buildProjectionTimeline(definition: ColonizationPlanetDefinition,
  phases: readonly TerraformingPhase[], currentPhaseId: string | null,
  activeVariant: PhasePathVariant): ColonizationProjectionTimeline {
  const currentPhase = phases.find((phase) => phase.id === currentPhaseId) ?? null;
  if (!currentPhase) return { currentPhaseId, pathVariant: activeVariant, options: [{
    selectionId: null, phaseId: null, label: 'Current', phaseLabel: 'Phase unavailable',
    order: -1, pathVariant: activeVariant, isCurrent: true,
  }] };
  const referencedIds = new Set(definition.regions.flatMap((region) =>
    region.projections.filter((projection) => projectionMatchesPath(projection.pathVariant,
      activeVariant)).map((projection) => projection.phaseId)));
  const future = phases.filter((phase) => phase.order > currentPhase.order && referencedIds.has(phase.id))
    .map((phase) => ({ selectionId: phase.id, phaseId: phase.id, label: phase.name,
      phaseLabel: phase.name, order: phase.order, pathVariant: activeVariant,
      isCurrent: false as const }));
  return { currentPhaseId, pathVariant: activeVariant, options: [{ selectionId: null,
    phaseId: currentPhase.id, label: 'Current', phaseLabel: currentPhase.name,
    order: currentPhase.order, pathVariant: activeVariant, isCurrent: true }, ...future] };
}

export function lookupRegionProjection(region: ColonizationRegionDefinition,
  input: ProjectionLookupInput, ocean?: OceanGeographyInput): RegionProjectionLookup {
  if (!input.phaseId) return unavailable(input, 'terraforming_state_unavailable');
  if (!input.phase) return unavailable(input, 'phase_unavailable');
  if (input.phase.pathVariant && input.phase.pathVariant !== input.activeVariant) {
    return unavailable(input, 'phase_not_on_active_path');
  }
  const projection = findRegionProjection(region.projections, input.phaseId,
    input.activeVariant, input.activeChoiceIds);
  if (!projection) return unavailable(input, 'region_projection_unavailable');
  return { status: 'available', phaseId: input.phaseId, phaseLabel: input.phase.name,
    pathVariant: input.activeVariant, isProjected: input.isProjected,
    projection: ocean ? applyOceanGeography(region, projection, input, ocean) : projection };
}

export function applyOceanGeography(region: ColonizationRegionDefinition, projection: RegionProjection,
  input: Pick<ProjectionLookupInput, 'activeVariant' | 'activeChoiceIds'>,
  ocean: OceanGeographyInput): RegionProjection {
  const geography = deriveOceanRegionGeography(ocean, region.id);
  const originalIndex = region.projections.indexOf(projection);
  const choices = new Set(input.activeChoiceIds);
  const dry = region.projections.slice(0, originalIndex + 1).reverse().find(candidate =>
    candidate.surfaceState !== 'submerged' &&
    projectionMatchesPath(candidate.pathVariant, input.activeVariant) &&
    (candidate.requiredChoiceIds ?? []).every(id => choices.has(id)));
  if (!dry && geography.state !== 'submerged') {
    throw new Error(`Missing dry projection for ${region.planetId}/${region.id}`);
  }
  const flags = projection.flags.filter(flag => !['submerged', 'coastal', 'future-coast'].includes(flag));
  if (geography.state !== 'land') flags.push(geography.state);
  const alternatives = ocean.map.oceanTraitAlternatives;
  const key = oceanTraitIdentity(region.id, projection.phaseId, projection.pathVariant, projection.requiredChoiceIds);
  const alternative = alternatives.overrides.find(entry =>
    oceanTraitIdentity(entry.regionId, entry.phaseId, entry.pathVariant, entry.requiredChoiceIds) === key);
  const stars = alternative ? geography.state === 'submerged' ? alternative.submerged : alternative.dry : projection;
  return { ...projection, surfaceState: geography.state, flags,
    fertilityStars: stars.fertilityStars, habitabilityStars: stars.habitabilityStars,
    oceanTraitSource: { purpose: alternatives.purpose, notice: alternatives.notice },
    mineralsStars: geography.state === 'submerged' ? 0 : (dry?.mineralsStars ?? projection.mineralsStars),
    biome: geography.state === 'submerged'
      ? projection.surfaceState === 'submerged' ? projection.biome : ocean.map.underwaterBiome
      : projection.surfaceState === 'submerged' ? dry?.biome ?? projection.biome : projection.biome };
}

export function findRegionProjection(projections: readonly RegionProjection[],
  phaseId: string | null, activeVariant: PhasePathVariant = 'default',
  activeChoiceIds: readonly string[] = []): RegionProjection | undefined {
  if (phaseId === null) return undefined;
  const activeChoices = new Set(activeChoiceIds);
  return projections.filter((entry) => entry.phaseId === phaseId &&
    projectionMatchesPath(entry.pathVariant, activeVariant) &&
    (entry.requiredChoiceIds ?? []).every((id) => activeChoices.has(id)))
    .sort((left, right) => (right.requiredChoiceIds?.length ?? 0) -
      (left.requiredChoiceIds?.length ?? 0))[0];
}

export function projectionMatchesPath(variant: PhasePathVariant | undefined,
  activeVariant: PhasePathVariant): boolean {
  return variant === undefined || variant === activeVariant;
}

function unavailable(input: ProjectionLookupInput,
  reason: ProjectionUnavailableReason): RegionProjectionLookup {
  return { status: 'unavailable', phaseId: input.phaseId,
    phaseLabel: input.phase?.name ?? null, pathVariant: input.activeVariant,
    isProjected: input.isProjected, reason };
}
