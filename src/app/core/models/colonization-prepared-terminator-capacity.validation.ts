import type { PreparedTerminatorCapacityQuery } from './colonization-prepared-terminator-capacity.model';
import { hasContractKeys, isContractArray, isContractObject } from './colonization-contract-validation';
import { isPreparedTerminatorExpansionClaim } from './colonization-prepared-terminator-claim.validation';
import { isTerminatorCityRecord } from './colonization-site.validation';
import { isTerminatorProjectDefinition } from './colonization-special-project.validation';

export function isPreparedTerminatorCapacityQuery(value: unknown): value is PreparedTerminatorCapacityQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['definition', 'city', 'pendingExpansions'])
    || !isTerminatorCityRecord(value['city']) || !isContractArray(value['pendingExpansions'])
    || !value['pendingExpansions'].every(isPreparedTerminatorExpansionClaim)) return false;
  const city = value['city'];
  const claims = value['pendingExpansions'];
  if (new Set(claims.map(claim => claim.projectId)).size !== claims.length
    || !claims.every(claim => claim.cityId === city.id && claim.routeId === city.routeId
      && claim.claimedYear >= city.commissionedYear)) return false;
  const definition = value['definition'];
  if (definition === null) return true;
  return isTerminatorProjectDefinition(definition) && isTerminatorCityRecord(city, definition)
    // Subtract first: no unsafe completed + pending addition even at MAX_SAFE_INTEGER.
    && claims.length <= definition.maximumExpansionModules - city.expansionModules;
}