import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { SettlementFocus } from './colonization-settlement.model';
import type { PopulationPreparationGate } from './colonization-tier.model';

/** Required full proposal contract. No authored/approved live natural-growth rates exist. */
export interface ColonyNaturalGrowthTuning {
  readonly baseAnnualGrowthRate: number;
  readonly baseGrowthEase: number;
  readonly habitabilityEasePerStar: number;
  readonly diminishingExponent: number;
  readonly growthByFocus: Readonly<Record<SettlementFocus, number>>;
}

export interface NaturalGrowthQuery {
  readonly kind: 'ordinary';
  /** Latest processed checkpoint population, not founding population. */
  readonly population: number;
  readonly habitabilityStars: number;
  readonly primaryFocus: SettlementFocus;
  readonly populationTuning?: ColonyPopulationTuning | null;
  readonly growthTuning?: ColonyNaturalGrowthTuning | null;
  /** Explicit caller-composed assignment adjustment (including secondary City residents).
   * No role weighting formula/default is authorized here; caller must supply one. */
  readonly roleModifier?: number | null;
}

export interface NaturalGrowthProposal {
  readonly status: 'proposed';
  readonly increment: number;
  readonly annualGrowthRate: number;
  readonly softCapacity: number;
  // Proposal is neither funded nor applied; no population, tier or event mutation.
}

export type NaturalGrowthResult = NaturalGrowthProposal | PopulationPreparationGate;