import type { ResourceStore } from './mercury-state.model';
import type { PreparedSettlerTarget } from './colonization-settler.model';

export interface FundedSettlerAllocation {
  readonly id: string;
  readonly target: PreparedSettlerTarget;
  readonly settlers: number;
  readonly reservedCost: Readonly<ResourceStore>;
  readonly createdYear: number;
}

export interface EarthSettlerPoolState {
  readonly availableSettlers: number;
  readonly allocations: readonly FundedSettlerAllocation[];
  readonly firstUnlockYear: number | null;
  readonly lastGrantYear: number | null;
}

export interface EarthSettlerPoolTuning {
  readonly startingGrant: number;
  readonly settlersPerYear: number;
}
