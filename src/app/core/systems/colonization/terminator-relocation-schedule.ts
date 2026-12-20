import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import { TERMINATOR_RELOCATION_DURATION_YEARS } from '../../models/colonization-terminator-relocation.validation';
import { getSettlerTargetIdentity, isPreparedSettlerTarget } from '../../models/colonization-settler.validation';

export { TERMINATOR_RELOCATION_DURATION_YEARS };

export interface TerminatorRelocationAllocation {
  readonly target: PreparedSettlerTarget;
  readonly residents: number;
  /** Residents already delivered to this target, not people on Earth. */
  readonly arrived: number;
}

export interface TerminatorRelocationSchedule {
  readonly startedYear: number;
  readonly allocations: readonly TerminatorRelocationAllocation[];
}

export interface TerminatorRelocationDue {
  readonly target: PreparedSettlerTarget;
  readonly residents: number;
}

export type TerminatorRelocationScheduleResult =
  | { readonly status: 'ready'; readonly due: readonly TerminatorRelocationDue[];
      readonly remaining: number; readonly completeAfterArrival: boolean }
  | { readonly status: 'rejected' };

/**
 * Calculates outstanding arrivals only. This does not reserve a destination, transfer
 * population, fund a project, or authorize a root-state mutation.
 */
export function getTerminatorRelocationDue(
  schedule: TerminatorRelocationSchedule, year: number,
): TerminatorRelocationScheduleResult {
  if (!schedule || !Number.isSafeInteger(schedule.startedYear) ||
      schedule.startedYear < 0 ||
      schedule.startedYear > Number.MAX_SAFE_INTEGER - TERMINATOR_RELOCATION_DURATION_YEARS ||
      !Number.isSafeInteger(year) || year < schedule.startedYear ||
      !Array.isArray(schedule.allocations)) return { status: 'rejected' };

  const elapsed = Math.min(year - schedule.startedYear, TERMINATOR_RELOCATION_DURATION_YEARS);
  const identities = new Set<string>();
  const settlementIds = new Set<string>();
  const due: TerminatorRelocationDue[] = [];
  let remaining = 0;
  let dueTotal = 0;
  for (const allocation of schedule.allocations) {
    if (!allocation || !isPreparedSettlerTarget(allocation.target) ||
        allocation.target.planetId !== 'venus' ||
        !Number.isSafeInteger(allocation.residents) || allocation.residents <= 0 ||
        !Number.isSafeInteger(allocation.arrived) || allocation.arrived < 0 ||
        allocation.arrived > allocation.residents) return { status: 'rejected' };
    const identity = getSettlerTargetIdentity(allocation.target);
    if (identities.has(identity) || settlementIds.has(allocation.target.settlementId)) {
      return { status: 'rejected' };
    }
    identities.add(identity);
    settlementIds.add(allocation.target.settlementId);
    // BigInt keeps the proportional schedule exact even at the safe-integer limit.
    const scheduled = Number(BigInt(allocation.residents) * BigInt(elapsed) /
      BigInt(TERMINATOR_RELOCATION_DURATION_YEARS));
    if (allocation.arrived > scheduled) return { status: 'rejected' };
    const outstanding = scheduled - allocation.arrived;
    remaining += allocation.residents - allocation.arrived;
    dueTotal += outstanding;
    if (!Number.isSafeInteger(remaining) || !Number.isSafeInteger(dueTotal)) return { status: 'rejected' };
    if (outstanding > 0) due.push({ target: allocation.target, residents: outstanding });
  }
  return { status: 'ready', due, remaining, completeAfterArrival: remaining === dueTotal };
}
