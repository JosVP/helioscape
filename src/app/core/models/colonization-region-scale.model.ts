import type { OrdinaryPopulationCapacityResult } from './colonization-population-capacity.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import type { RegionSizePlanetId } from './colonization-region-size.model';

/** Explicit owning map; sample size facts never supply founding authority. */
export interface PreparedRegionScaleFacts {
  readonly mapId: string;
  readonly regionSize: PreparedRegionSizeRead;
  readonly populationTuning: ColonyPopulationTuning | null;
}

/** Identity is explicit because characteristic snapshots contain no identity. */
export interface PreparedRegionScaleQuery {
  readonly planetId: RegionSizePlanetId;
  readonly regionId: string;
  readonly regionScale: PreparedRegionScaleFacts;
  readonly currentHabitabilityStars: number;
  readonly forecastHabitabilityStars: number | null;
}

/** Detached descriptive facts and independent current/projected capacity gates. */
export interface PreparedRegionScaleRead {
  readonly regionSize: PreparedRegionSizeRead | null;
  readonly current: OrdinaryPopulationCapacityResult;
  readonly forecast: OrdinaryPopulationCapacityResult | null;
}