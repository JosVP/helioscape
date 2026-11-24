import type { SettlerAccountingResult } from '../../models/colonization-settler.model';
import { isSettlerAccountingQuery } from '../../models/colonization-settler.validation';

/** Disjoint caller-supplied buckets, not a root mutation or proof of actual funding.
 * Validate ALL arrays before summing. BigInt prevents rounded-away overflow.
 */
export function getSettlerAccounting(query: unknown): SettlerAccountingResult {
  if (!isSettlerAccountingQuery(query)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const allocated = query.allocations.reduce((sum, item) => sum + BigInt(item.settlers), 0n);
  const inFlight = query.inFlight.reduce((sum, item) => sum + BigInt(item.settlers), 0n);
  const allPeople = BigInt(query.unallocatedOnEarth) + allocated + inFlight + BigInt(query.residentPopulation);
  if (allPeople > BigInt(Number.MAX_SAFE_INTEGER)) {
    return Object.freeze({ status: 'rejected', reason: 'arithmetic_overflow' });
  }
  return Object.freeze({ status: 'ready', totals: Object.freeze({ unallocated: query.unallocatedOnEarth,
    allocated: Number(allocated), inFlight: Number(inFlight), resident: query.residentPopulation,
    allPeople: Number(allPeople) }) });
}