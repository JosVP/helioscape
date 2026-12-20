export interface SimulationYearProcessor {
  readonly id: string;
  readonly order: number;
  processYear(year: number): void;
}

export interface SimulationMonthProcessor {
  readonly id: string;
  readonly order: number;
  processMonth(year: number, month: number): void;
}

export interface SimulationTimelineReconciler {
  readonly id: string;
  readonly order: number;
  reconcileDate(year: number, month: number): void;
}

export enum SimulationMonthOrder {
  MercuryWork = 100,
}

export enum SimulationYearOrder {
  Research = 100,
  PlanetUnlock = 200,
  Terraforming = 300,
  BioProgression = 400,
  MercuryProduction = 500,
  Colonization = 600,
  TerminatorPropulsion = 650,
  DysonProduction = 700,
  Kardashev = 800,
  CultureEvents = 900,
}

export enum SimulationTimelineReconcileOrder {
  MercuryArrivals = 100,
}
