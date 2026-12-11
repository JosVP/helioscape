import type { CivilizationProfiles } from './colonization-contract-config.model';
import type { ColonizationContractDefinitions, ColonizationEconomyDefinitions } from './colonization-contract-definitions.model';
import type { CivilizationProfileDefinition } from './colonization-milestone.model';
import { isColonizationContractConfig, isCivilizationProfiles } from './colonization-contract-config.validation';
import { hasContractKeys, isContractObject } from './colonization-contract-validation';
import { isColonyEconomyTuning, isColonyPopulationTuning } from './colonization-economy.validation';
import { isSettlementFocusDefinitions } from './colonization-focus.validation';
import { isPreparedAtmosphericSiteDefinitions } from './colonization-prepared-atmospheric-site.validation';

export function isColonizationEconomyDefinitions(value: unknown): value is ColonizationEconomyDefinitions {
  return isContractObject(value) && hasContractKeys(value, ['economy', 'population'])
    && isColonyEconomyTuning(value['economy']) && isColonyPopulationTuning(value['population']);
}

function hasRequiredConditions(profile: CivilizationProfileDefinition): boolean {
  const conditions = profile.conditions;
  if (conditions.filter(condition => condition.kind === 'colonization_unlocked').length !== 1) return false;
  const coverage = conditions.filter(condition => condition.kind === 'production_coverage');
  if (coverage.length !== 3 || !['food', 'minerals', 'components'].every(resource =>
    coverage.filter(condition => condition.resource === resource && condition.minimumRatio === 1).length === 1)) {
    return false;
  }
  const spin = conditions.filter(condition => condition.kind === 'venus_spin');
  if (profile.id === 'mars') return conditions.length === 4 && spin.length === 0;
  if (spin.length !== 1 || spin[0].state !== (profile.id === 'venus_spun' ? 'spun' : 'unspun')) return false;
  if (profile.id === 'venus_spun') return conditions.length === 5;
  const diversity = conditions.filter(condition => condition.kind === 'environment_diversity');
  const development = conditions.filter(condition => condition.kind === 'ordinary_development');
  // NOTE: D5 producer reachability and D6 alternative qualification stay gated; this is preparation only.
  return conditions.length === 7 && diversity.length === 1 && development.length === 1
    && diversity[0].minimumDistinct === 2 && diversity[0].environments.length === 3
    && ['cloud', 'terminator', 'underwater'].every(environment =>
      diversity[0].environments.some(item => item === environment))
    && development[0].environment === 'underwater' && development[0].minimumTier === 'developed';
}

export function isRequiredCivilizationProfiles(value: unknown): value is CivilizationProfiles {
  return isCivilizationProfiles(value)
    && hasRequiredConditions(value.mars) && hasRequiredConditions(value.venus_spun)
    && hasRequiredConditions(value.venus_unspun);
}

export function isColonizationContractDefinitions(value: unknown): value is ColonizationContractDefinitions {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['economy', 'population', 'profiles', 'focuses', 'cloudSites'], ['terminator', 'outposts'])
    || !isColonizationEconomyDefinitions({ economy: value['economy'], population: value['population'] })
    || !isRequiredCivilizationProfiles(value['profiles'])
    || !isSettlementFocusDefinitions(value['focuses'])
    || !isPreparedAtmosphericSiteDefinitions(value['cloudSites'])) return false;
  const { focuses: _focuses, cloudSites: _cloudSites, ...config } = value;
  return isColonizationContractConfig(config);
}