import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import type { RegionSizePlanetId } from './colonization-region-size.model';
import type { PopulationPreparationGate } from './colonization-tier.model';

export interface OrdinaryPopulationCapacityQuery {
  readonly planetId: RegionSizePlanetId;
  readonly regionId: string;
  readonly habitabilityStars: number;
  readonly regionSize: PreparedRegionSizeRead;
  readonly populationTuning?: ColonyPopulationTuning | null;
}

/** Positive-star factors retained for shortest-decimal exact resident thresholds. */
export interface AreaScaledPopulationCapacityFactors {
  readonly kind: 'area_scaled';
  readonly habitabilityStars: number;
  readonly perStarCapacity: number;
  readonly sizeMultiplier: number;
}

export interface SealedPioneerPopulationCapacityFactors {
  readonly kind: 'sealed_pioneer';
  readonly capacity: number;
}

export type OrdinaryPopulationCapacityFactors =
  | AreaScaledPopulationCapacityFactors
  | SealedPioneerPopulationCapacityFactors;

export interface OrdinaryPopulationCapacityReady {
  readonly status: 'ready';
  readonly softCapacity: number;
  readonly factors: OrdinaryPopulationCapacityFactors;
}

export type OrdinaryPopulationCapacityResult = OrdinaryPopulationCapacityReady | PopulationPreparationGate;