import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { CloudSettlementPopulationConfig } from './colonization-cloud-settlement.model';
import type { OrdinaryPopulationCapacityFactors } from './colonization-population-capacity.model';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import type { RegionSizePlanetId } from './colonization-region-size.model';
import type { RegionalOrCloudSettlementRecord, SettlementTier } from './colonization-settlement.model';

/** Explicit ordinary-only numeric kernel; never pass special-site population here. */
export interface OrdinaryTierQuery {
  readonly planetId: RegionSizePlanetId;
  readonly regionId: string;
  readonly regionSize: PreparedRegionSizeRead;
  readonly population: number;
  readonly habitabilityStars: number;
  readonly populationTuning?: ColonyPopulationTuning | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

export interface SettlementTierQuery {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly regionSize: PreparedRegionSizeRead;
  readonly habitabilityStars: number;
  readonly populationTuning?: ColonyPopulationTuning | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
}

export interface CloudSettlementTierQuery {
  readonly population: number;
  readonly populationConfig: CloudSettlementPopulationConfig;
}

export interface CloudSettlementTierReady {
  readonly status: 'ready';
  readonly tier: SettlementTier;
  readonly hardCapacity: number;
  readonly nextThreshold: number | null;
}

export type CloudSettlementTierResult = CloudSettlementTierReady
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' };

export type PopulationPreparationGate =
  | { readonly status: 'approval_required'; readonly reason: 'population_tuning'
      | 'economy_tuning' | 'cloud_development'
      | 'natural_growth_tuning' | 'region_size' }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' };

export interface OrdinaryTierReady {
  readonly status: 'ready';
  readonly tier: SettlementTier;
  readonly softCapacity: number;
  readonly capacityFactors: OrdinaryPopulationCapacityFactors;
  readonly outputModifier: number;
  // Tier alone grants no secondary action, landing treatment or culture event.
}

export type SettlementTierResult = OrdinaryTierReady | PopulationPreparationGate;