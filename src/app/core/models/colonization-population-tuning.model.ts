export interface SettlementTierThresholds {
  readonly established: number;
  readonly developed: number;
  readonly highly_developed: number;
}

export interface ColonyPopulationTuning {
  readonly softCapacityPerHabitabilityStar: number;
  /** Fractions of soft capacity, strictly increasing and between zero and one. */
  readonly tierThresholds: SettlementTierThresholds;
  // D10 sealed-pioneer/zero-Habitability policy is deliberately absent.
}