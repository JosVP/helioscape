import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { SettlementTier } from './colonization-settlement.model';

export type PositiveCharacteristicStars = 1 | 2 | 3 | 4 | 5;
export type StarModifiers = Readonly<Record<PositiveCharacteristicStars, number>>;
export type TierModifiers = Readonly<Record<SettlementTier, number>>;

/** Authored rates in tonnes/resident/year. No imports, currency or approval defaults. */
export interface ColonyEconomyTuning {
  readonly consumptionPerResidentYear: ColonyResourceAmounts;
  readonly productionPerResidentYear: ColonyResourceAmounts;
  readonly starModifiers: StarModifiers;
  readonly tierModifiers: TierModifiers;
  readonly reserveCapacityConsumptionRatio: number;
  // D3 regional-potential formula, D4 shrink reconciliation and D10 zero stars remain gated.
}