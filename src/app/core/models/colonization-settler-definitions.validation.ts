import type { InvestmentPreset } from './colonization-config.model';
import type { ColonizationIdentityTuning } from './colonization-history.model';
import { hasContractKeys, isContractId, isContractObject, isPopulationCount,
  isPositiveQuantity } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isSettlementTier } from './colonization-settlement.validation';
import { isInvestmentPresetId } from './colonization-settler.validation';

/** Descriptor-safe boundary for the actual existing preset shape; no price policy added. */
export function isSettlerInvestmentPreset(value: unknown): value is InvestmentPreset {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'displayName', 'opportunityCost', 'durationMultiplier', 'mercuryCost'])
    || !isInvestmentPresetId(value['id']) || !isContractId(value['displayName'])
    || !isContractId(value['opportunityCost']) || !isPositiveQuantity(value['durationMultiplier'])) return false;
  const cost = value['mercuryCost'];
  const keys = ['commonOre', 'rareMetals', 'polarVolatiles'];
  return isContractObject(cost) && hasContractKeys(cost, keys) && keys.every(key => isPopulationCount(cost[key]));
}

export function isSettlerInvestmentPresets(value: unknown): value is readonly InvestmentPreset[] {
  return isEconomyDataArray(value) && value.length === 3 && value.every(isSettlerInvestmentPreset)
    && new Set(value.map(item => item.id)).size === value.length;
}

/** Validates supplied current identity definition, then callers reuse validateSettlementName. */
export function isSettlerNamePolicy(value: unknown): value is ColonizationIdentityTuning {
  if (!isContractObject(value) || !hasContractKeys(value, ['minimumNameLength', 'maximumNameLength',
    'firstMillionPopulation', 'centennialYears', 'gardenMinimumFertilityStars',
    'industrialMinimumMineralStars', 'metropolisStages', 'tags'])
    || !isPopulationCount(value['minimumNameLength']) || value['minimumNameLength'] < 1
    || !isPopulationCount(value['maximumNameLength']) || value['maximumNameLength'] < value['minimumNameLength']
    || !isPopulationCount(value['firstMillionPopulation']) || value['firstMillionPopulation'] === 0
    || !isPopulationCount(value['centennialYears']) || value['centennialYears'] === 0) return false;
  for (const key of ['gardenMinimumFertilityStars', 'industrialMinimumMineralStars']) {
    if (!isPopulationCount(value[key]) || value[key] > 5) return false;
  }
  const stages = value['metropolisStages'];
  const tags = value['tags'];
  const ids = ['planetary_capital', 'first_settlement', 'pioneer_city', 'garden_city',
    'industrial_heartland', 'coastal_metropolis', 'atmospheric_pioneer',
    'marine_city', 'terminator_city', 'largest_city', 'historic_capital', 'first_cloud_settlement',
    'primary_agriculture_focus', 'primary_mining_focus', 'primary_city_focus',
    'secondary_agriculture_focus', 'secondary_mining_focus', 'secondary_city_focus'];
  return isEconomyDataArray(stages) && stages.every(isSettlementTier)
    && new Set(stages).size === stages.length && isEconomyDataArray(tags) && tags.length > 0
    && tags.every(tag => isContractObject(tag) && hasContractKeys(tag, ['id', 'label'])
      && typeof tag['id'] === 'string' && ids.includes(tag['id']) && isContractId(tag['label']))
    && new Set(tags.map(tag => (tag as Record<string, unknown>)['id'])).size === tags.length;
}