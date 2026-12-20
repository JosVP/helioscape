import type { ResourceStore } from './mercury-state.model';
import type { PreparedSettlerTarget } from './colonization-settler.model';

export interface EarthSettlerTransit {
  readonly id: string;
  readonly allocationId: string;
  readonly target: PreparedSettlerTarget;
  readonly settlers: number;
  readonly paidCost: Readonly<ResourceStore>;
  readonly launchedYear: number;
  readonly arrivalYear: number;
  readonly propulsionMode: 'chemical' | 'fusion';
}
