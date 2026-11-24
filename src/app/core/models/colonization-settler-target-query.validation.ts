import type { SettlerTargetAvailabilityQuery } from './colonization-settler-target-query.model';
import { hasContractKeys, isContractId, isContractObject } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isRegionalOrCloudSettlementRecord } from './colonization-settlement.validation';
import { isSettlementFocusDefinitions } from './colonization-focus.validation';
import { isCloudSiteDefinition } from './colonization-site.validation';
import { isPreparedSettlerTarget } from './colonization-settler.validation';
import { isSettlerInvestmentPresets, isSettlerNamePolicy } from './colonization-settler-definitions.validation';
import { isSettlerEnvironmentPermission, isSettlerOrdinaryReachFacts } from './colonization-settler-reach.validation';
import { hasCoherentSettlerTargetFacts } from './colonization-settler-target-facts';

export function isSettlerTargetAvailabilityQuery(value: unknown): value is SettlerTargetAvailabilityQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['target', 'settlements',
    'pendingOrdinaryProjects', 'pendingCloudProjects', 'ordinaryReach', 'ordinaryEnvironmentPermission',
    'focusDefinitions', 'cloudSites', 'investmentPresets', 'namePolicy'])
    || !isPreparedSettlerTarget(value['target']) || !isEconomyDataArray(value['settlements'])
    || !value['settlements'].every(isRegionalOrCloudSettlementRecord)
    || !isEconomyDataArray(value['pendingOrdinaryProjects'])
    || !value['pendingOrdinaryProjects'].every(claim => isContractObject(claim)
      && hasContractKeys(claim, ['target', 'reservationId']) && isContractId(claim['reservationId'])
      && isPreparedSettlerTarget(claim['target']) && claim['target'].kind === 'ordinary_founding')
    || !isEconomyDataArray(value['pendingCloudProjects'])
    || !value['pendingCloudProjects'].every(claim => isContractObject(claim)
      && hasContractKeys(claim, ['target']) && isPreparedSettlerTarget(claim['target'])
      && claim['target'].kind === 'cloud_project')) return false;
  const focuses = value['focusDefinitions'];
  const sites = value['cloudSites'];
  // Protect nested array behaviour BEFORE the existing guards iterate authored permissions.
  if (focuses !== null && (!isEconomyDataArray(focuses) || !focuses.every(focus =>
    isContractObject(focus) && hasContractKeys(focus, ['id', 'label', 'description', 'characteristic',
      'resource', 'allowedOrdinaryEnvironments', 'cloudAllowed'])
    && isEconomyDataArray(focus['allowedOrdinaryEnvironments'])) || !isSettlementFocusDefinitions(focuses))) return false;
  if (sites !== null && (!isEconomyDataArray(sites) || !sites.every(site => isContractObject(site)
    && hasContractKeys(site, ['kind', 'id', 'planetId', 'characteristics', 'allowedFocuses'])
    && isEconomyDataArray(site['allowedFocuses'])) || !sites.every(isCloudSiteDefinition)
    || new Set(sites.map(site => site.id)).size !== sites.length)) return false;
  if (value['ordinaryReach'] !== null && !isSettlerOrdinaryReachFacts(value['ordinaryReach'])
    || value['ordinaryEnvironmentPermission'] !== null
      && !isSettlerEnvironmentPermission(value['ordinaryEnvironmentPermission'])
    || value['investmentPresets'] !== null && !isSettlerInvestmentPresets(value['investmentPresets'])
    || value['namePolicy'] !== null && !isSettlerNamePolicy(value['namePolicy'])) return false;
  // Full structural guard completed before semantic cross-reference checks.
  return hasCoherentSettlerTargetFacts(value as unknown as SettlerTargetAvailabilityQuery);
}