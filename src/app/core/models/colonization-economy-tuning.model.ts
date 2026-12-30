import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { SettlementTier } from './colonization-settlement.model';

export type PositiveCharacteristicStars = 1 | 2 | 3 | 4 | 5;
export type StarModifiers = Readonly<Record<PositiveCharacteristicStars, number>>;
export type TierModifiers = Readonly<Record<SettlementTier, number>>;

export interface ColonyResearchImprovements {
  readonly denseLivingGrowthMultiplier: number;
  readonly molecularFabricationOutputMultiplier: number;
  readonly foodSynthesisOutputMultiplier: number;
}

/** Authored rates in tonnes/resident/year. No imports, currency or approval defaults. */
export interface ColonyEconomyTuning {
  readonly consumptionPerResidentYear: ColonyResourceAmounts;
  readonly productionPerResidentYear: ColonyResourceAmounts;
  readonly starModifiers: StarModifiers;
  readonly tierModifiers: TierModifiers;
  readonly researchImprovements: ColonyResearchImprovements;
  readonly reserveCapacityConsumptionRatio: number;
  // Cloud sites use fixed authored traits and population thresholds alongside these shared rates.
}