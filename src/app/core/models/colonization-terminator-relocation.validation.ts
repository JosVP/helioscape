import type {
  PreparedTerminatorRelocationClaim, TerminatorRelocationAllocation, TerminatorRelocationPlan,
} from './colonization-terminator-relocation.model';
import type { ResourceStore } from './mercury-state.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject,
  isPopulationCount } from './colonization-contract-validation';
import { isPreparedSettlerTarget } from './colonization-settler.validation';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
export const TERMINATOR_RELOCATION_DURATION_YEARS = 3;

export function isTerminatorRelocationPlan(value: unknown): value is TerminatorRelocationPlan {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'id', 'cityId', 'startedYear', 'sourcePopulation', 'paidCost', 'allocations', 'completedYear',
  ]) || !isContractId(value['id']) || !isContractId(value['cityId'])
    || !isPopulationCount(value['startedYear']) || !isPopulationCount(value['sourcePopulation'])
    || value['sourcePopulation'] <= 0 || !isResourceStore(value['paidCost'])
    || !isContractArray(value['allocations']) || value['allocations'].length === 0) return false;
  const completedYear = value['completedYear'];
  if (completedYear !== null && (!isPopulationCount(completedYear)
    || completedYear !== value['startedYear'] + TERMINATOR_RELOCATION_DURATION_YEARS)) return false;
  const seenTargets = new Set<string>();
  const seenSettlements = new Set<string>();
  const seenNames = new Set<string>();
  let totalResidents = 0;
  let allArrived = true;
  for (const candidate of value['allocations']) {
    if (!isTerminatorRelocationAllocation(candidate)) return false;
    const target = candidate.target;
    const settlementId = target.settlementId;
    const identity = JSON.stringify([target.kind, target.kind === 'existing_settlement'
      ? settlementId : target.projectId]);
    totalResidents += candidate.residents;
    if (!Number.isSafeInteger(totalResidents) || seenTargets.has(identity)
      || seenSettlements.has(settlementId) || settlementId === value['id']) return false;
    if (target.kind === 'ordinary_founding') {
      if (target.projectId === settlementId || target.projectId === value['id']
        || seenNames.has(target.settlementName)) return false;
      seenNames.add(target.settlementName);
    }
    seenTargets.add(identity);
    seenSettlements.add(settlementId);
    allArrived &&= candidate.arrived === candidate.residents;
  }
  return totalResidents === value['sourcePopulation']
    && (completedYear === null ? !allArrived : allArrived);
}

export function isPreparedTerminatorRelocationClaim(value: unknown): value is PreparedTerminatorRelocationClaim {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['id', 'cityId', 'claimedYear', 'allocations', 'expectedCost'])
    || !isContractId(value['id']) || !isContractId(value['cityId'])
    || !isPopulationCount(value['claimedYear']) || !isResourceStore(value['expectedCost'])
    || !isContractArray(value['allocations']) || value['allocations'].length === 0) return false;
  return value['allocations'].every(isTerminatorRelocationAllocation);
}

export function isTerminatorRelocationAllocation(value: unknown): value is TerminatorRelocationAllocation {
  return isContractObject(value) && hasContractKeys(value, ['target', 'residents', 'arrived'])
    && isPreparedSettlerTarget(value['target'])
    && value['target'].planetId === 'venus'
    && (value['target'].kind === 'existing_settlement'
      || value['target'].kind === 'ordinary_founding')
    && isPopulationCount(value['residents']) && value['residents'] > 0
    && isPopulationCount(value['arrived']) && value['arrived'] <= value['residents'];
}

function isResourceStore(value: unknown): value is Readonly<ResourceStore> {
  return isContractObject(value) && hasContractKeys(value, RESOURCES)
    && RESOURCES.every(resource => isPopulationCount(value[resource]));
}
