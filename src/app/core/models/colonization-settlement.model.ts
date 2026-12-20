import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { PlanetId } from './planet.model';

export type SettlementFocus = 'agriculture' | 'mining' | 'city';
export type CloudSettlementFocus = Exclude<SettlementFocus, 'mining'>;
export type OrdinarySettlementEnvironment = 'surface' | 'coastal' | 'underwater';
export type SettlementTier = 'pioneer' | 'established' | 'developed' | 'highly_developed';

export interface SettlementIdentityPopulation<P extends string = PlanetId> {
  readonly id: string;
  readonly name: string;
  readonly planetId: P;
  readonly population: number;
  readonly progress: SettlementProgress;
}

export interface SettlementProgress {
  /** Fractional resident progress, always less than one after whole residents are credited. */
  readonly naturalGrowth: number;
  /** Fractional tonnes not yet credited to whole-unit colony reserves. */
  readonly production: Readonly<ColonyResourceAmounts>;
}

export interface SecondaryFocusAllocation {
  readonly focus: SettlementFocus;
  readonly assignedPopulation: number;
  /** Initial secondary target is ceil(activationPrimaryPopulation / 2), fixed once. */
  readonly activationPrimaryPopulation: number;
  /** Integer carry for deterministic 2:1 allocation, restricted to 0, 1 or 2. */
  readonly splitRemainder: 0 | 1 | 2;
}

export interface OrdinarySettlementRecord extends SettlementIdentityPopulation {
  readonly kind: 'ordinary';
  readonly planetId: 'mars' | 'venus';
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly primaryFocus: SettlementFocus;
  readonly foundedYear: number;
  readonly secondaryFocus: SecondaryFocusAllocation | null;
  // Primary population and tier are derived, never stored here.
}

export interface CloudSettlementRecord extends SettlementIdentityPopulation {
  readonly kind: 'cloud';
  readonly planetId: 'venus';
  readonly siteId: string;
  readonly primaryFocus: CloudSettlementFocus;
  readonly foundedYear: number;
  // NOTE: D10 does not authorize ordinary tiers or secondary focus for cloud sites.
}

export type RegionalOrCloudSettlementRecord = OrdinarySettlementRecord | CloudSettlementRecord;