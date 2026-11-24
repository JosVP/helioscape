import type { PreparedTerminatorClaim, PreparedTerminatorCommissionClaim,
  PreparedTerminatorExpansionClaim } from './colonization-prepared-terminator-claim.model';
import { hasContractKeys, isContractId, isContractObject, isFiniteQuantity } from './colonization-contract-validation';

export function isPreparedTerminatorClaim(value: unknown): value is PreparedTerminatorClaim {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['kind', 'funding', 'projectId', 'cityId', 'planetId', 'routeId', 'claimedYear'], ['name'])) return false;
  const keys = ['kind', 'funding', 'projectId', 'cityId', 'planetId', 'routeId', 'claimedYear'];
  return value['funding'] === 'unfunded' && value['planetId'] === 'venus'
    && isContractId(value['projectId']) && isContractId(value['cityId'])
    && isContractId(value['routeId']) && isFiniteQuantity(value['claimedYear'])
    && (value['kind'] === 'terminator_commission'
      ? hasContractKeys(value, [...keys, 'name']) && isContractId(value['name'])
      : value['kind'] === 'terminator_expansion' && hasContractKeys(value, keys));
}

export function isPreparedTerminatorCommissionClaim(value: unknown): value is PreparedTerminatorCommissionClaim {
  return isPreparedTerminatorClaim(value) && value.kind === 'terminator_commission';
}

export function isPreparedTerminatorExpansionClaim(value: unknown): value is PreparedTerminatorExpansionClaim {
  return isPreparedTerminatorClaim(value) && value.kind === 'terminator_expansion';
}

export function hasSamePreparedTerminatorClaim(a: PreparedTerminatorClaim, b: PreparedTerminatorClaim): boolean {
  return a.kind === b.kind && a.projectId === b.projectId && a.cityId === b.cityId
    && a.planetId === b.planetId && a.routeId === b.routeId && a.claimedYear === b.claimedYear
    && (a.kind !== 'terminator_commission'
      || (b.kind === 'terminator_commission' && a.name === b.name));
}