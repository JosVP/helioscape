import type { CivilizationProfiles } from './colonization-contract-config.model';
import type { ColonizationContractDefinitions, ColonizationEconomyDefinitions } from './colonization-contract-definitions.model';
import type { CivilizationProfileDefinition } from './colonization-milestone.model';
import { isColonizationContractConfig, isCivilizationProfiles } from './colonization-contract-config.validation';
import { hasContractKeys, isContractArray, isContractObject } from './colonization-contract-validation';
import { isColonyEconomyTuning, isColonyPopulationTuning } from './colonization-economy.validation';
import { isColonizationImportConversionTuning } from './colonization-imports.validation';
import { isDysonPanelFundingTuning } from './colonization-dyson-funding.validation';
import { isColonizationFoundingSupportTuning } from './colonization-support.validation';
import { isSettlementFocusDefinitions } from './colonization-focus.validation';
import { isPreparedAtmosphericSiteDefinitions } from './colonization-prepared-atmospheric-site.validation';
import { isColonyNaturalGrowthTuning } from './colonization-natural-growth.validation';
import { isPreparedTerminatorProject } from './colonization-prepared-terminator-project.validation';
import { isPreparedResearchOutpostPlanetData } from './colonization-prepared-outpost.validation';

export function isColonizationEconomyDefinitions(value: unknown): value is ColonizationEconomyDefinitions {
  return isContractObject(value) && hasContractKeys(value,
    ['economy', 'population', 'importConversions', 'dysonFunding', 'foundingSupport'])
    && isColonyEconomyTuning(value['economy']) && isColonyPopulationTuning(value['population'])
    && isColonizationImportConversionTuning(value['importConversions'])
    && isDysonPanelFundingTuning(value['dysonFunding'])
    && isColonizationFoundingSupportTuning(value['foundingSupport']);
}

function hasRequiredConditions(profile: CivilizationProfileDefinition): boolean {
  const conditions = profile.conditions;
  if (conditions.filter(condition => condition.kind === 'colonization_unlocked').length !== 1) return false;
  const coverage = conditions.filter(condition => condition.kind === 'production_coverage');
  const resources = profile.id === 'venus_unspun' ? ['food', 'components'] : ['food', 'minerals', 'components'];
  if (coverage.length !== resources.length || !resources.every(resource =>
    coverage.filter(condition => condition.resource === resource && condition.minimumRatio === 1).length === 1)) {
    return false;
  }
  const spin = conditions.filter(condition => condition.kind === 'venus_profile');
  if (profile.id === 'mars') return conditions.length === 4 && spin.length === 0;
  if (spin.length !== 1 || spin[0].state !== (profile.id === 'venus_spun' ? 'spun' : 'unspun')) return false;
  if (profile.id === 'venus_spun') return conditions.length === 5;
  const diversity = conditions.filter(condition => condition.kind === 'environment_diversity');
  const development = conditions.filter(condition => condition.kind === 'non_cloud_development');
  return conditions.length === 6 && diversity.length === 1 && development.length === 1
    && diversity[0].minimumDistinct === 2 && diversity[0].environments.length === 3
    && ['cloud', 'terminator', 'underwater'].every(environment =>
      diversity[0].environments.some(item => item === environment))
    && development[0].environment === 'underwater' && development[0].minimumTier === 'developed'
    && development[0].terminatorMinimumPopulation === 600_000;
}

export function isRequiredCivilizationProfiles(value: unknown): value is CivilizationProfiles {
  return isCivilizationProfiles(value) && hasRequiredConditions(value.mars)
    && hasRequiredConditions(value.venus_spun) && hasRequiredConditions(value.venus_unspun);
}

export function isColonizationContractDefinitions(value: unknown): value is ColonizationContractDefinitions {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['economy', 'population', 'importConversions', 'dysonFunding', 'foundingSupport',
      'naturalGrowth', 'profiles', 'focuses', 'cloudSites'],
    ['terminator', 'outposts', 'outpostSites'])
    || !isColonizationEconomyDefinitions({ economy: value['economy'], population: value['population'],
      importConversions: value['importConversions'], dysonFunding: value['dysonFunding'],
      foundingSupport: value['foundingSupport'] })
    || !isColonyNaturalGrowthTuning(value['naturalGrowth'])
    || !isRequiredCivilizationProfiles(value['profiles'])
    || !isSettlementFocusDefinitions(value['focuses'])
    || !isPreparedAtmosphericSiteDefinitions(value['cloudSites'])
    || Object.hasOwn(value, 'terminator') && !isPreparedTerminatorProject(value['terminator'])
    || Object.hasOwn(value, 'outpostSites') && !isPreparedOutpostCatalog(value['outpostSites'])) return false;
  const { focuses: _focuses, cloudSites: _cloudSites, importConversions: _importConversions,
    dysonFunding: _dysonFunding, foundingSupport: _foundingSupport,
    naturalGrowth: _naturalGrowth, outpostSites: _outpostSites, ...config } = value;
  return isColonizationContractConfig(config);
}

function isPreparedOutpostCatalog(value: unknown): boolean {
  if (!isContractArray(value) || value.length !== 8) return false;
  const planets: string[] = [];
  const siteIds = new Set<string>();
  const componentIds = new Set<string>();
  const findingIds = new Set<string>();
  const cultureEventIds = new Set<string>();
  for (const item of value) {
    if (!isPreparedResearchOutpostPlanetData(item)) return false;
    planets.push(item.planetId);
    for (const site of item.sites) {
      if (siteIds.has(site.definition.id) || componentIds.has(site.componentId)) return false;
      siteIds.add(site.definition.id);
      componentIds.add(site.componentId);
      for (const finding of site.findings) {
        if (findingIds.has(finding.id) || cultureEventIds.has(finding.cultureEventId)) return false;
        findingIds.add(finding.id);
        cultureEventIds.add(finding.cultureEventId);
      }
    }
  }
  return ['mars', 'venus', 'jupiter', 'saturn', 'uranus', 'neptune', 'europa', 'enceladus']
    .every(planetId => planets.includes(planetId)) && new Set(planets).size === planets.length;
}