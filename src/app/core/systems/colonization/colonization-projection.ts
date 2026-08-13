import type {
  ColonizationPlanetDefinition, ColonizationProjectionTimeline,
  ColonizationRegionDefinition, PhasePathVariant, ProjectionLookupInput,
  PlanetTerraformingState, ProjectionUnavailableReason, RegionProjection,
  RegionProjectionLookup, TerraformingPhase,
} from '@app/core/models';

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
  input: ProjectionLookupInput): RegionProjectionLookup {
  if (!input.phaseId) return unavailable(input, 'terraforming_state_unavailable');
  if (!input.phase) return unavailable(input, 'phase_unavailable');
  if (input.phase.pathVariant && input.phase.pathVariant !== input.activeVariant) {
    return unavailable(input, 'phase_not_on_active_path');
  }
  const projection = findRegionProjection(region.projections, input.phaseId,
    input.activeVariant, input.activeChoiceIds);
  if (!projection) return unavailable(input, 'region_projection_unavailable');
  return { status: 'available', phaseId: input.phaseId, phaseLabel: input.phase.name,
    pathVariant: input.activeVariant, isProjected: input.isProjected, projection };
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
