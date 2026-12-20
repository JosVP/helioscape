import type { ResourceStore } from './mercury-state.model';

export type TerminatorPropulsionOrderKind = 'repair' | 'upgrade';
export type TerminatorPropulsionOrderStage =
  | 'funding' | 'funded' | 'fabricating' | 'in_transit' | 'complete';

export interface TerminatorPropulsionOrder {
  readonly id: string;
  readonly kind: TerminatorPropulsionOrderKind;
  readonly stage: TerminatorPropulsionOrderStage;
  readonly cost: Readonly<ResourceStore>;
  readonly paid: Readonly<ResourceStore>;
  readonly debt: Readonly<ResourceStore>;
  readonly orderedYear: number;
  readonly completedYear: number | null;
}

/** Persistent state for the three independently powered Terminator drive units. */
export interface TerminatorPropulsionState {
  readonly unitCount: 3;
  readonly failedUnit: 0 | 1 | 2 | null;
  readonly failureCount: number;
  readonly firstFailureYear: number | null;
  readonly nextFailureYear: number | null;
  readonly robustResearchAvailableYear: number | null;
  readonly robustResearchCompletedYear: number | null;
  readonly upgraded: boolean;
  readonly orders: readonly TerminatorPropulsionOrder[];
}
