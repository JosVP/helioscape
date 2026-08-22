import type {
  ColonizationSharedData, InvestmentPreset, SettlementDevelopmentStage,
} from './colonization.model';
import type { ResourceStore } from './mercury-state.model';

const STAGES: readonly SettlementDevelopmentStage[] =
  ['pioneer', 'established', 'developed', 'highly_developed'];
const RESOURCE_KEYS: readonly (keyof ResourceStore)[] =
  ['commonOre', 'rareMetals', 'polarVolatiles'];

export function validateColonizationShared(shared: ColonizationSharedData,
  errors: string[]): void {
  validateIdentity(shared, errors);
  validatePositiveNumbers(shared, errors);
  validateBounds(shared, errors);
  validateStages(shared, errors);
  const presetIds = new Set<string>();
  shared.investmentPresets.forEach((preset) => {
    if (presetIds.has(preset.id)) errors.push(`duplicate investment preset id "${preset.id}"`);
    presetIds.add(preset.id);
    validatePreset(preset, errors);
  });
  if (shared.investmentPresets.length !== 3) {
    errors.push('exactly three investment presets are required');
  }
}

function validateIdentity(shared: ColonizationSharedData, errors: string[]): void {
  const identity = shared.identity;
  const tagIds = identity.tags.map((tag) => tag.id);
  if (!Number.isInteger(identity.minimumNameLength) ||
      !Number.isInteger(identity.maximumNameLength) ||
      identity.minimumNameLength < 1 || identity.maximumNameLength < identity.minimumNameLength ||
      !Number.isInteger(identity.firstMillionPopulation) || identity.firstMillionPopulation <= 0 ||
      !Number.isInteger(identity.centennialYears) || identity.centennialYears <= 0 ||
      identity.gardenMinimumFertilityStars < 0 || identity.gardenMinimumFertilityStars > 5 ||
      identity.industrialMinimumMineralStars < 0 || identity.industrialMinimumMineralStars > 5) {
    errors.push('settlement identity tuning is invalid');
  }
  if (tagIds.length === 0 || new Set(tagIds).size !== tagIds.length ||
      identity.tags.some((tag) => tag.label.trim().length === 0) ||
      identity.metropolisStages.some((stage) => !STAGES.includes(stage))) {
    errors.push('settlement identity tags or metropolis stages are invalid');
  }
}

function validatePositiveNumbers(shared: ColonizationSharedData, errors: string[]): void {
  const positiveFields = {
    baseAnnualGrowthRate: shared.growth.baseAnnualGrowthRate,
    diminishingPopulationScale: shared.growth.diminishingPopulationScale,
    diminishingExponent: shared.growth.diminishingExponent,
    cadenceYears: shared.settlerCadence.cadenceYears,
    settlersPerCadence: shared.settlerCadence.settlersPerCadence,
    earthSettlerRouteCount: shared.earthSettlerRoutes.length,
    industryPerMineralStar: shared.regionalEconomy.industryPerMineralStar,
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
}

function validateBounds(shared: ColonizationSharedData, errors: string[]): void {
  const growthValues = Object.values(shared.growth);
  const economyValues = Object.values(shared.regionalEconomy)
    .filter((value): value is number => typeof value === 'number');
  const engineeredValues = Object.values(shared.regionalEconomy.engineeredSupportBySettlementType);
  if ([...growthValues, ...economyValues, ...engineeredValues]
    .some((value) => !Number.isFinite(value) || value < 0)) {
    errors.push('growth and regional economy tuning must be finite and non-negative');
  }
  if (shared.growth.minimumGrowthEase > shared.growth.maximumGrowthEase ||
      shared.regionalEconomy.maximumIndustryDiscount >= 1) {
    errors.push('growth ease or industry discount bounds are invalid');
  }
  if (!Number.isInteger(shared.minimumFoundingSettlers) || !Number.isInteger(shared.settlerStep) ||
      !Number.isInteger(shared.settlerCadence.cadenceYears) ||
      !Number.isInteger(shared.settlerCadence.settlersPerCadence)) {
    errors.push('settler tuning must use whole years and people');
  }
  const routeIds = shared.earthSettlerRoutes.map((route) => route.destinationPlanetId);
  if (routeIds.length !== 2 || new Set(routeIds).size !== routeIds.length ||
      routeIds.some((id) => id !== 'mars' && id !== 'venus') || shared.earthSettlerRoutes.some((route) =>
        !Number.isInteger(route.chemicalLaunchIntervalYears) || route.chemicalLaunchIntervalYears <= 0 ||
        !Number.isInteger(route.chemicalLaunchOffsetYears) ||
        !Number.isInteger(route.chemicalTransitYears) || route.chemicalTransitYears <= 0 ||
        !Number.isInteger(route.fusionTransitYears) || route.fusionTransitYears <= 0)) {
    errors.push('Earth settler routes must define both destinations and valid whole-year timing');
  }
  const milestones = shared.regionalEconomy.selfSufficiencyMilestones;
  if (milestones.some((value, index) => value <= 0 || value > 100 ||
      (index > 0 && value <= milestones[index - 1]))) {
    errors.push('Self-Sufficiency milestones must be unique ascending percentages');
  }
}

function validateStages(shared: ColonizationSharedData, errors: string[]): void {
  const stages = shared.developmentStages;
  if (stages.length !== STAGES.length || stages.some((stage, index) => stage.id !== STAGES[index])) {
    errors.push(`development stages must be ordered: ${STAGES.join(', ')}`);
  }
  stages.forEach((stage, index) => {
    const previous = stages[index - 1];
    if (!Number.isInteger(stage.minimumPopulation) || stage.minimumPopulation < 0 ||
        (previous && stage.minimumPopulation <= previous.minimumPopulation)) {
      errors.push(`stage "${stage.id}" has invalid population threshold`);
    }
    if (!Number.isFinite(stage.regionalOutputMultiplier) || stage.regionalOutputMultiplier < 0 ||
        stage.minimumCompletedInvestments !== index || stage.growthEaseBonus < 0 ||
        stage.developmentDurationMultiplier <= 0) {
      errors.push(`stage "${stage.id}" has invalid output, investment, or growth tuning`);
    }
  });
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
