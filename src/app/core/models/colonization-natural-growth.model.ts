import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { SettlementFocus } from './colonization-settlement.model';
import type { PopulationPreparationGate } from './colonization-tier.model';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import type { RegionSizePlanetId } from './colonization-region-size.model';

/** Explicit focus-neutral proposal tuning; no explicit per-birth fee. */
export interface ColonyNaturalGrowthTuning {
  readonly baseAnnualGrowthRate: number;
  readonly baseGrowthEase: number;
  readonly habitabilityEasePerStar: number;
}

export interface NaturalGrowthQuery {
  readonly kind: 'ordinary';
  readonly planetId: RegionSizePlanetId;
  readonly regionId: string;
  readonly regionSize: PreparedRegionSizeRead;
  /** Latest processed checkpoint population, not founding population. */
  readonly population: number;
  readonly habitabilityStars: number;
  readonly primaryFocus: SettlementFocus;
  readonly populationTuning?: ColonyPopulationTuning | null;
  readonly growthTuning?: ColonyNaturalGrowthTuning | null;
}

export interface CloudNaturalGrowthQuery {
  readonly kind: 'cloud';
  readonly population: number;
  readonly incomingResidents: number;
  readonly hardCapacity: number;
  readonly growthTuning?: ColonyNaturalGrowthTuning | null;
}

export interface TerminatorNaturalGrowthQuery {
  readonly kind: 'terminator';
  readonly population: number;
  readonly incomingResidents: number;
  readonly capacity: number;
  readonly growthTuning?: ColonyNaturalGrowthTuning | null;
}

export interface NaturalGrowthProposal {
  readonly status: 'proposed';
  /** Fractional unfinished progress; caller credits only completed whole residents. */
  readonly increment: number;
  readonly annualGrowthRate: number;
  readonly softCapacity: number;
  // Proposal is neither funded nor applied; no population, tier or event mutation.
}

export interface CloudNaturalGrowthProposal {
  readonly status: 'proposed';
  readonly increment: number;
  readonly annualGrowthRate: number;
  readonly hardCapacity: number;
}

export interface TerminatorNaturalGrowthProposal {
  readonly status: 'proposed';
  readonly increment: number;
  readonly annualGrowthRate: number;
  readonly capacity: number;
}

export type NaturalGrowthResult = NaturalGrowthProposal | PopulationPreparationGate;
export type CloudNaturalGrowthResult = CloudNaturalGrowthProposal | PopulationPreparationGate;
export type TerminatorNaturalGrowthResult = TerminatorNaturalGrowthProposal | PopulationPreparationGate;