import { isPreparedSettlerTarget } from '../models/colonization-settler.validation';
import { array, nullable, number, object, oneOf, resources, shape, text } from './save-validation';

const allocation = shape({
  id: text, target: isPreparedSettlerTarget, settlers: number, reservedCost: resources, createdYear: number,
});
const transit = shape({
  id: text, allocationId: text, target: isPreparedSettlerTarget, settlers: number,
  paidCost: resources, launchedYear: number, arrivalYear: number,
  propulsionMode: oneOf('chemical', 'fusion'),
});
const pool = shape({
  availableSettlers: number, allocations: array(isFundedSettlerAllocation),
  firstUnlockYear: nullable(number), lastGrantYear: nullable(number),
});

export function isFundedSettlerAllocation(value: unknown): boolean {
  if (!allocation(value)) return false;
  const record = value as Record<string, unknown>;
  if (!isContractId(record['id']) || !isPositivePopulation(record['settlers'])
    || !isNonnegativeYear(record['createdYear']) || !hasSafeResources(record['reservedCost'])) return false;
  return true;
}

export function isEarthSettlerTransit(value: unknown): boolean {
  if (!transit(value)) return false;
  const record = value as Record<string, unknown>;
  if (!isContractId(record['id']) || !isContractId(record['allocationId'])
    || !isPositivePopulation(record['settlers']) || !hasSafeResources(record['paidCost'])) return false;
  const launched = record['launchedYear'], arrival = record['arrivalYear'];
  return isNonnegativeYear(launched) && isNonnegativeYear(arrival)
    && arrival > launched && arrival <= Number.MAX_SAFE_INTEGER;
}

export function isValidEarthTransitArray(value: unknown): boolean {
  if (!array(isEarthSettlerTransit)(value)) return false;
  const transits = value as readonly Record<string, unknown>[];
  return new Set(transits.map(item => item['id'])).size === transits.length;
}

export function isEarthSettlerPool(value: unknown): boolean {
  if (!object(value) || !pool(value)) return false;
  const state = value as Record<string, unknown>;
  const available = state['availableSettlers'];
  const allocations = state['allocations'] as readonly Record<string, unknown>[];
  if (!isPopulationCount(available) ||
      new Set(allocations.map(item => item['id'])).size !== allocations.length) return false;
  const allocated = allocations.reduce((total, item) => total + (item['settlers'] as number), 0);
  if (!Number.isSafeInteger(allocated) || !Number.isSafeInteger(available + allocated)) return false;
  const firstYear = state['firstUnlockYear'], lastYear = state['lastGrantYear'];
  if (firstYear === null) return lastYear === null && available === 0 && allocations.length === 0;
  return Number.isSafeInteger(firstYear) && Number.isSafeInteger(lastYear)
    && (firstYear as number) >= 0 && (lastYear as number) >= (firstYear as number);
}

export function hasUniqueColonizationTransportIds(value: unknown): boolean {
  if (!object(value)) return false;
  const state = value as Record<string, unknown>;
  const poolState = state['earthSettlerPool'] as Record<string, unknown>;
  const allocations = poolState['allocations'] as readonly Record<string, unknown>[];
  const allocationIds = new Set(allocations.map(item => item['id'] as string));
  const transitIds = new Set<string>();
  const linkedAllocationIds = new Set<string>();
  for (const planetId of ['mars', 'venus'] as const) {
    const planet = state[planetId] as Record<string, unknown>;
    const transits = planet['earthSettlerTransits'] as readonly Record<string, unknown>[];
    for (const item of transits) {
      const id = item['id'] as string;
      const allocationId = item['allocationId'] as string;
      if (transitIds.has(id) || allocationIds.has(allocationId)
        || linkedAllocationIds.has(allocationId)) return false;
      transitIds.add(id);
      linkedAllocationIds.add(allocationId);
    }
  }
  return true;
}

function isContractId(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPopulationCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === 'number' && value >= 0;
}

function isPositivePopulation(value: unknown): boolean {
  return isPopulationCount(value) && value > 0;
}

function isNonnegativeYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function hasSafeResources(value: unknown): boolean {
  if (!resources(value)) return false;
  const amounts = value as Record<string, unknown>;
  return ['commonOre', 'rareMetals', 'polarVolatiles']
    .every(resource => isPopulationCount(amounts[resource]));
}
