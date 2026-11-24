import type {
  ColonizationRegionDefinition, PhasePathVariant, ProjectionSurfaceState,
  TerraformingPhase, TerraformingPlanetData,
} from '@app/core/models';

const SURFACE_ORDER: Readonly<Record<ProjectionSurfaceState, number>> = {
  land: 0, future_coast: 1, coastal: 2, submerged: 3,
};

export function validateRegionProjections(region: ColonizationRegionDefinition,
  terraforming: TerraformingPlanetData, errors: string[]): void {
  const phases = allPhases(terraforming);
  const choiceIds = new Set(phases.flatMap((phase) => phase.choices.map((choice) => choice.id)));
  const seen = new Set<string>();
  for (const projection of region.projections) {
    const requiredChoices = [...(projection.requiredChoiceIds ?? [])].sort();
    const key = `${projection.phaseId}:${projection.pathVariant ?? 'common'}:${requiredChoices.join('+')}`;
    if (seen.has(key)) errors.push(`region "${region.id}" repeats projection "${key}"`);
    seen.add(key);
    const phase = phases.find((item) => item.id === projection.phaseId);
    if (!phase) {
      errors.push(`region "${region.id}" has unknown projection phase "${projection.phaseId}"`);
      continue;
    }
    if (projection.pathVariant !== phase.pathVariant) {
      errors.push(`region "${region.id}" projection "${projection.phaseId}" has wrong path variant`);
    }
    if (new Set(requiredChoices).size !== requiredChoices.length ||
        requiredChoices.some((id) => !choiceIds.has(id))) {
      errors.push(`region "${region.id}" projection "${projection.phaseId}" has invalid choices`);
    }
    validateStars(region.id, projection, errors);
    validateSurface(region.id, projection.surfaceState, projection.flags, errors);
  }
  for (const phase of terraforming.phases) {
    const expectedKey = `${phase.id}:${phase.pathVariant ?? 'common'}:`;
    if (!seen.has(expectedKey)) {
      errors.push(`region "${region.id}" is missing projection "${expectedKey}"`);
    }
  }
  for (const variant of variants(terraforming)) validateProjectionOrder(region, phases, variant, errors);
}

function validateProjectionOrder(region: ColonizationRegionDefinition,
  phases: readonly TerraformingPhase[], variant: PhasePathVariant, errors: string[]): void {
  let lastOrder = -1;
  let lastSurface = -1;
  for (const projection of region.projections.filter((item) =>
    (!item.pathVariant || item.pathVariant === variant) &&
    (item.requiredChoiceIds?.length ?? 0) === 0)) {
    const order = phases.find((phase) => phase.id === projection.phaseId)?.order;
    if (order === undefined) continue;
    if (order <= lastOrder) errors.push(`region "${region.id}" projections are out of order for ${variant}`);
    if (SURFACE_ORDER[projection.surfaceState] < lastSurface) {
      errors.push(`region "${region.id}" coastline regresses for ${variant}`);
    }
    lastOrder = order;
    lastSurface = SURFACE_ORDER[projection.surfaceState];
  }
}

function validateStars(regionId: string, projection: ColonizationRegionDefinition['projections'][number],
  errors: string[]): void {
  for (const [name, value] of Object.entries({ minerals: projection.mineralsStars,
    fertility: projection.fertilityStars, habitability: projection.habitabilityStars })) {
    if (!Number.isInteger(value) || value < 0 || value > 5) {
      errors.push(`region "${regionId}" has invalid ${name} stars`);
    }
  }
}

function validateSurface(regionId: string, state: ProjectionSurfaceState,
  flags: readonly string[], errors: string[]): void {
  const requiredFlag: Partial<Record<ProjectionSurfaceState, string>> = {
    future_coast: 'future-coast', coastal: 'coastal', submerged: 'submerged',
  };
  const flag = requiredFlag[state];
  if (flag && !flags.includes(flag)) {
    errors.push(`region "${regionId}" surface state "${state}" requires flag "${flag}"`);
  }
  if (state === 'land' && flags.some((item) =>
    item === 'future-coast' || item === 'coastal' || item === 'submerged')) {
    errors.push(`region "${regionId}" land projection has coastline/submergence flag`);
  }
}

function allPhases(data: TerraformingPlanetData): readonly TerraformingPhase[] {
  return data.openingDecision ? [data.openingDecision, ...data.phases] : data.phases;
}

function variants(data: TerraformingPlanetData): readonly PhasePathVariant[] {
  const result = new Set<PhasePathVariant>(['default']);
  allPhases(data).forEach((phase) => { if (phase.pathVariant) result.add(phase.pathVariant); });
  return [...result];
}
