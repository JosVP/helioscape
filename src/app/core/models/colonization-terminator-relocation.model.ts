import type { ResourceStore } from './mercury-state.model';
import type { PreparedSettlerTarget } from './colonization-settler.model';

export interface TerminatorRelocationAllocation {
  readonly target: PreparedSettlerTarget;
  readonly residents: number;
  readonly arrived: number;
}

export interface TerminatorRelocationPlan {
  readonly id: string;
  readonly cityId: string;
  readonly startedYear: number;
  readonly sourcePopulation: number;
  readonly paidCost: Readonly<ResourceStore>;
  readonly allocations: readonly TerminatorRelocationAllocation[];
  readonly completedYear: number | null;
}

export interface PreparedTerminatorRelocationClaim {
  readonly id: string;
  readonly cityId: string;
  readonly claimedYear: number;
  readonly allocations: readonly TerminatorRelocationAllocation[];
  readonly expectedCost: Readonly<ResourceStore>;
}
