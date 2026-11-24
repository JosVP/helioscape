import type { SettlerEnvironmentPermission,
  SettlerOrdinaryReachFacts } from './colonization-settler-target-query.model';
import { hasContractKeys, isContractId, isContractObject } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { validateRegionReachGraph } from '../systems/colonization/colonization-reach-graph';
import { validatePreparedRegionReachState } from '../systems/colonization/colonization-reach-state';

function isReachResident(value: unknown): boolean {
  if (!isContractObject(value) || !hasContractKeys(value, ['id', 'kind', 'planetId'], ['regionId'])
    || !isContractId(value['id']) || !isContractId(value['planetId'])) return false;
  if (value['kind'] === 'ordinary') return hasContractKeys(value, ['id', 'kind', 'planetId', 'regionId'])
    && isContractId(value['regionId']);
  return (value['kind'] === 'cloud' || value['kind'] === 'terminator' || value['kind'] === 'outpost')
    && (!Object.hasOwn(value, 'regionId') || value['regionId'] === null || isContractId(value['regionId']));
}

function isReachReservation(value: unknown): boolean {
  return isContractObject(value) && hasContractKeys(value, ['id', 'kind', 'planetId', 'regionId'])
    && isContractId(value['id']) && isContractId(value['planetId']) && isContractId(value['regionId'])
    && (value['kind'] === 'ordinary_founding' || value['kind'] === 'ordinary_descent');
}

/** Existing typed reach validators are not unknown-input guards. Protect every nested
 * descriptor/array before calling them; never invoke an authored getter or strip a claim.
 */
export function isSettlerOrdinaryReachFacts(value: unknown): value is SettlerOrdinaryReachFacts {
  if (!isContractObject(value) || !hasContractKeys(value, ['graph', 'state'])) return false;
  const graph = value['graph'];
  const state = value['state'];
  if (!isContractObject(graph) || !hasContractKeys(graph, ['planetId', 'regions'])
    || (graph['planetId'] !== 'mars' && graph['planetId'] !== 'venus')
    || !isEconomyDataArray(graph['regions']) || !graph['regions'].every(region =>
      isContractObject(region) && hasContractKeys(region, ['id', 'planetId', 'neighborRegionIds'])
      && isContractId(region['id']) && isContractId(region['planetId'])
      && isEconomyDataArray(region['neighborRegionIds']) && region['neighborRegionIds'].every(isContractId))
    || !isContractObject(state) || !hasContractKeys(state, ['residents', 'reservations'])
    || !isEconomyDataArray(state['residents']) || !state['residents'].every(isReachResident)
    || !isEconomyDataArray(state['reservations']) || !state['reservations'].every(isReachReservation)) return false;
  // All fields are descriptor-checked above; assertions bridge typed legacy validators only.
  const facts = value as unknown as SettlerOrdinaryReachFacts;
  try {
    validateRegionReachGraph(facts.graph);
    validatePreparedRegionReachState(facts.graph, facts.state);
    return true;
  } catch {
    return false;
  }
}

export function isSettlerEnvironmentPermission(value: unknown): value is SettlerEnvironmentPermission {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['planetId', 'regionId', 'environment', 'eligibility'])
    || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus') || !isContractId(value['regionId'])
    || typeof value['environment'] !== 'string'
    || !['surface', 'coastal', 'underwater'].includes(value['environment'])) return false;
  const eligibility = value['eligibility'];
  return isContractObject(eligibility) && (hasContractKeys(eligibility, ['eligible'])
    && eligibility['eligible'] === true || hasContractKeys(eligibility, ['eligible', 'reason'])
    && eligibility['eligible'] === false && isContractId(eligibility['reason']));
}