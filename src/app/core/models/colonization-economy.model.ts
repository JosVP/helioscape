/** Colony domain quantities, in tonnes; never Mercury ResourceStore streams. */
export interface ColonyResourceAmounts {
  readonly food: number;
  readonly minerals: number;
  readonly components: number;
}

export type ColonyResource = keyof ColonyResourceAmounts;

/** Null leaves zero-consumption coverage semantics to the owning economy plan. */
export interface ColonyResourceCoverage {
  readonly food: number | null;
  readonly minerals: number | null;
  readonly components: number | null;
}

/** Derived read model only. Do not persist annual values or storage capacity. */
export interface PlanetEconomySnapshot {
  readonly planetId: 'mars' | 'venus';
  readonly year: number;
  readonly annualProduction: ColonyResourceAmounts;
  readonly annualConsumption: ColonyResourceAmounts;
  /** Signed tonnes/year, unlike stock/production/consumption quantities. */
  readonly annualSurplus: ColonyResourceAmounts;
  /** Uncapped production/consumption ratios, not percentages or import coverage. */
  readonly productionCoverage: ColonyResourceCoverage;
  readonly reserveCapacity: ColonyResourceAmounts;
}