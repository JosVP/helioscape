import type { RegionCharacteristicSnapshot } from './colonization-characteristics.model';
import type { ColonyResource, ColonyResourceAmounts } from './colonization-economy.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import type { RegionalOrCloudSettlementRecord, SettlementFocus, SettlementTier } from './colonization-settlement.model';

/** Structural resource identity, not authored rates or automatic focus selection. */
export const FOCUS_RESOURCE: Readonly<Record<SettlementFocus, ColonyResource>> = Object.freeze({
  agriculture: 'food', mining: 'minerals', city: 'components',
});

export interface RoleProductionQuery {
  readonly assignedPopulation: number;
  readonly focus: SettlementFocus;
  readonly matchingStars: number;
  readonly outputModifier?: number | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

/** Dimensioned low-level arithmetic seam; settlement queries derive D3 potential internally. */
export interface SecondaryRegionalPotential {
  readonly focus: SettlementFocus;
  /** Full matching-role regional potential in tonnes/year, not tonnes/resident/year. */
  readonly fullRoleProductionPerYear: number;
}

export interface SecondaryRoleProductionQuery extends RoleProductionQuery {
  readonly secondaryRegionalPotential?: SecondaryRegionalPotential | null;
}

export interface SecondaryPotentialCapQuery {
  readonly rawAssignedRoleOutput: number;
  readonly fullRegionalPotential: number;
}

export interface SettlementProductionQuery {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly characteristics: RegionCharacteristicSnapshot;
  readonly regionSize: PreparedRegionSizeRead;
  readonly economyTuning?: ColonyEconomyTuning | null;
  readonly populationTuning?: ColonyPopulationTuning | null;
}

export type ProductionPreparationFailure =
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' }
  | { readonly status: 'approval_required'; readonly reason: 'economy_tuning' | 'population_tuning'
      | 'output_modifier' | 'cloud_development'
      | 'secondary_potential' | 'region_size' | 'zero_star_size_policy' };

export interface RoleProductionReady {
  readonly status: 'ready';
  readonly resource: ColonyResource;
  readonly annualProduction: number;
}

export interface SecondaryPotentialCapReady {
  readonly status: 'ready';
  readonly annualProduction: number;
}

export interface SettlementProductionReady {
  readonly status: 'ready';
  readonly tier: SettlementTier;
  readonly annualProduction: ColonyResourceAmounts;
  readonly primaryAnnualProduction: ColonyResourceAmounts;
  /** Capped output only; no uncapped secondary snapshot escapes the query. */
  readonly secondaryAnnualProduction: ColonyResourceAmounts;
}

export type RoleProductionResult = RoleProductionReady | ProductionPreparationFailure;
export type SecondaryPotentialCapResult = SecondaryPotentialCapReady | ProductionPreparationFailure;
export type SettlementProductionResult = SettlementProductionReady | ProductionPreparationFailure;