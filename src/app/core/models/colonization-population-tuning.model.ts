import type { RegionSizeTuning } from './colonization-region-size.model';

export interface SettlementTierThresholds {
  readonly established: number;
  readonly developed: number;
  readonly highly_developed: number;
}

export interface ColonyPopulationTuning {
  readonly softCapacityPerHabitabilityStar: number;
  readonly zeroHabitabilitySealedCapacity: number;
  /** Fractions of soft capacity, strictly increasing and between zero and one. */
  readonly tierThresholds: SettlementTierThresholds;
  readonly regionSize: RegionSizeTuning;
}