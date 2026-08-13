import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationUnlockRequirement,
  InvestmentPreset, SettlementDevelopmentStage,
} from './colonization.model';
import type { ResourceStore } from './mercury-state.model';
import type { TerraformingData, TerraformingPlanetData } from './terraforming.model';

const STAGES: readonly SettlementDevelopmentStage[] =
  ['pioneer', 'established', 'developed', 'highly_developed'];
const RESOURCE_KEYS: readonly (keyof ResourceStore)[] =
  ['commonOre', 'rareMetals', 'polarVolatiles'];

export function validateColonizationData(shared: ColonizationSharedData,
  planets: readonly ColonizationPlanetDefinition[], terraforming: TerraformingData): void {
  const errors: string[] = [];
  validateStages(shared, errors);
  validateSharedTuning(shared, errors);
  const presetIds = new Set<string>();
  shared.investmentPresets.forEach((preset) => {
    if (presetIds.has(preset.id)) errors.push(`duplicate investment preset id "${preset.id}"`);
    presetIds.add(preset.id);
    validatePreset(preset, errors);
  });
  if (shared.investmentPresets.length !== 3) {
    errors.push('exactly three investment presets are required');
  }
  const regionIds = new Set<string>();
  const policyIds = new Set<string>();
  const planetIds = new Set<string>();
  const settlementIds = new Set<string>();
  for (const planet of planets) {
    if (planetIds.has(planet.planetId)) errors.push(`duplicate colonization planet "${planet.planetId}"`);
    planetIds.add(planet.planetId);
    const terraformingPlanet = terraforming.planets[planet.planetId];
    validatePlanet(planet, terraformingPlanet, regionIds, policyIds, settlementIds, errors);
  }
  if (errors.length > 0) throw new Error(`Colonization data invalid:\n- ${errors.join('\n- ')}`);
}

function validateSharedTuning(shared: ColonizationSharedData, errors: string[]): void {
  const positiveFields = {
    baseAnnualGrowthRate: shared.baseAnnualGrowthRate,
    baseFoundingDurationYears: shared.baseFoundingDurationYears,
    baseDevelopmentDurationYears: shared.baseDevelopmentDurationYears,
    adjacentDurationMultiplier: shared.adjacentDurationMultiplier,
    adjacentCostMultiplier: shared.adjacentCostMultiplier,
    strategicLeapCostMultiplier: shared.strategicLeapCostMultiplier,
    minimumFoundingSettlers: shared.minimumFoundingSettlers,
    settlerStep: shared.settlerStep,
  };
  for (const [name, value] of Object.entries(positiveFields)) {
    if (!Number.isFinite(value) || value <= 0) errors.push(`shared tuning "${name}" must be positive`);
  }
  if (!Number.isInteger(shared.minimumFoundingSettlers) || !Number.isInteger(shared.settlerStep)) {
    errors.push('settler tuning must use whole people');
  }
}

function validateStages(shared: ColonizationSharedData, errors: string[]): void {
  const stages = shared.developmentStages;
  if (stages.length !== STAGES.length || stages.some((stage, index) => stage.id !== STAGES[index])) {
    errors.push(`development stages must be ordered: ${STAGES.join(', ')}`);
  }
  for (let index = 0; index < stages.length; index += 1) {
    const stage = stages[index];
    const previous = stages[index - 1];
    if (!Number.isInteger(stage.minimumPopulation) || stage.minimumPopulation < 0 ||
        (previous && stage.minimumPopulation <= previous.minimumPopulation)) {
      errors.push(`stage "${stage.id}" has invalid population threshold`);
    }
    if (!Number.isFinite(stage.regionalOutputMultiplier) || stage.regionalOutputMultiplier < 0) {
      errors.push(`stage "${stage.id}" has invalid output multiplier`);
    }
  }
}

function validatePreset(preset: InvestmentPreset, errors: string[]): void {
  if (preset.displayName.trim().length === 0 || preset.opportunityCost.trim().length === 0) {
    errors.push(`investment preset "${preset.id}" needs labels`);
  }
  if (!Number.isFinite(preset.durationMultiplier) || preset.durationMultiplier <= 0) {
    errors.push(`investment preset "${preset.id}" has invalid duration multiplier`);
  }
  const keys = Object.keys(preset.mercuryCost);
  if (keys.length !== RESOURCE_KEYS.length || keys.some((key) =>
    !RESOURCE_KEYS.includes(key as keyof ResourceStore))) {
    errors.push(`investment preset "${preset.id}" has invalid Mercury resource keys`);
  }
  for (const key of RESOURCE_KEYS) {
    const value = preset.mercuryCost[key];
    if (!Number.isInteger(value) || value < 0) {
      errors.push(`investment preset "${preset.id}" has invalid ${key} cost`);
    }
  }
}

function validatePlanet(planet: ColonizationPlanetDefinition,
  terraforming: TerraformingPlanetData | undefined, allRegions: Set<string>, allPolicies: Set<string>,
  allSettlements: Set<string>, errors: string[]): void {
  if (!terraforming) {
    errors.push(`planet "${planet.planetId}" has no terraforming data`);
    return;
  }
  if (!Number.isInteger(planet.startingSettlers) || planet.startingSettlers < 0 ||
      planet.lockedReason.trim().length === 0) {
    errors.push(`planet "${planet.planetId}" has invalid starting settlers or locked reason`);
  }
  const localRegions = new Set(planet.regions.map((region) => region.id));
  for (const region of planet.regions) {
    if (region.planetId !== planet.planetId) {
      errors.push(`region "${region.id}" has wrong planet "${region.planetId}"`);
    }
    if (allRegions.has(region.id)) errors.push(`duplicate region id "${region.id}"`);
    allRegions.add(region.id);
    if (!Number.isFinite(region.center.latitude) || region.center.latitude < -90 ||
        region.center.latitude > 90 || !Number.isFinite(region.center.longitude) ||
        region.center.longitude < -180 || region.center.longitude > 180) {
      errors.push(`region "${region.id}" has invalid coordinates`);
    }
    if (!Number.isFinite(region.foundingCostMultiplier) || region.foundingCostMultiplier <= 0 ||
        !Number.isFinite(region.establishmentYears) || region.establishmentYears <= 0 ||
        region.currentValueLabel.trim().length === 0 || region.futureValueLabel.trim().length === 0) {
      errors.push(`region "${region.id}" has invalid founding tuning or labels`);
    }
    const projectionPhases = new Set<string>();
    for (const neighbor of region.neighborRegionIds) {
      if (!localRegions.has(neighbor)) errors.push(`region "${region.id}" has unknown neighbor "${neighbor}"`);
      const reverse = planet.regions.find((item) => item.id === neighbor);
      if (reverse && !reverse.neighborRegionIds.includes(region.id)) {
        errors.push(`adjacency is not symmetric between "${region.id}" and "${neighbor}"`);
      }
    }
    for (const projection of region.projections) {
      if (projectionPhases.has(projection.phaseId)) {
        errors.push(`region "${region.id}" repeats projection "${projection.phaseId}"`);
      }
      projectionPhases.add(projection.phaseId);
      if (!getPhaseIds(terraforming).has(projection.phaseId)) {
        errors.push(`region "${region.id}" has unknown projection phase "${projection.phaseId}"`);
      }
      for (const [name, value] of Object.entries({ minerals: projection.mineralsStars,
        fertility: projection.fertilityStars, livability: projection.livabilityStars })) {
        if (!Number.isInteger(value) || value < 0 || value > 5) {
          errors.push(`region "${region.id}" has invalid ${name} stars`);
        }
      }
    }
  }
  for (const policy of planet.unlockPolicies) {
    if (allPolicies.has(policy.id)) errors.push(`duplicate unlock policy id "${policy.id}"`);
    allPolicies.add(policy.id);
    policy.requirements.forEach((requirement) =>
      validateRequirement(requirement, terraforming, policy.id, errors));
  }
  for (const settlement of planet.startingSettlements) {
    if (allSettlements.has(settlement.id)) errors.push(`duplicate settlement id "${settlement.id}"`);
    allSettlements.add(settlement.id);
    if (settlement.regionId !== null && !localRegions.has(settlement.regionId)) {
      errors.push(`settlement "${settlement.id}" has unknown region "${settlement.regionId}"`);
    }
  }
}

function validateRequirement(requirement: ColonizationUnlockRequirement,
  terraforming: TerraformingPlanetData, policyId: string, errors: string[]): void {
  const phaseIds = getPhaseIds(terraforming);
  const choiceIds = getChoiceIds(terraforming);
  if (requirement.type === 'phase_progress' && (!phaseIds.has(requirement.phaseId) ||
      requirement.minimum < 0 || requirement.minimum > 1)) {
    errors.push(`policy "${policyId}" has invalid phase progress requirement`);
  }
  if (requirement.type === 'choice_active' && !choiceIds.has(requirement.choiceId)) {
    errors.push(`policy "${policyId}" has unknown choice "${requirement.choiceId}"`);
  }
}

function getPhaseIds(data: TerraformingPlanetData): Set<string> {
  return new Set([...(data.openingDecision ? [data.openingDecision.id] : []),
    ...data.phases.map((phase) => phase.id)]);
}

function getChoiceIds(data: TerraformingPlanetData): Set<string> {
  return new Set([...(data.openingDecision?.choices ?? []), ...data.phases.flatMap((phase) => phase.choices)]
    .map((choice) => choice.id));
}
