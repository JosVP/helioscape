import type { RegionCharacteristicSnapshot } from './colonization-characteristics.model';
import type { ConsumptionPreparationFailure, OutpostConsumptionQuery } from './colonization-consumption.model';
import type { ColonyResourceAmounts, PlanetEconomySnapshot } from './colonization-economy.model';
import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type { CloudSettlementPopulationConfig } from './colonization-cloud-settlement.model';
import type { ProductionPreparationFailure } from './colonization-production.model';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import type { CloudSettlementRecord, RegionalOrCloudSettlementRecord } from './colonization-settlement.model';

export interface PlanetEconomySettlementRow {
  readonly settlement: RegionalOrCloudSettlementRecord;
  readonly characteristics: RegionCharacteristicSnapshot;
  readonly regionSize: PreparedRegionSizeRead;
}

/** Current caller-supplied facts only. Not an elapsed interval or active-root adapter. */
export interface PlanetEconomyQuery {
  readonly planetId: 'mars' | 'venus';
  readonly year: number;
  readonly settlements: readonly PlanetEconomySettlementRow[];
  /** Cloud records with fixed authored traits need no surface-region size. */
  readonly cloudSettlements?: readonly CloudSettlementRecord[];
  /** Required when any cloud settlement is included; omitted/null keeps cloud production gated. */
  readonly cloudPopulationConfig?: CloudSettlementPopulationConfig | null;
  readonly economyTuning?: ColonyEconomyTuning | null;
  readonly ordinaryEconomyTuning?: ColonyEconomyTuning;
  readonly populationTuning?: ColonyPopulationTuning | null;
  /** One ordinary planetary pool, supplied explicitly; display permits stock above capacity. */
  readonly reserveStock: ColonyResourceAmounts;
  /** Explicit [] when none. Every outpost remains outside ordinary production/consumption. */
  readonly outposts: readonly OutpostConsumptionQuery[];
}

export interface PlanetEconomyReady {
  readonly status: 'ready';
  readonly snapshot: PlanetEconomySnapshot;
  readonly reserveStock: ColonyResourceAmounts;
  /** Annual isolated imported tonnes; NOT local production or ordinary coverage. */
  readonly isolatedOutpostImports: ColonyResourceAmounts;
}

export type PlanetEconomyFailure = ProductionPreparationFailure | ConsumptionPreparationFailure;
export type PlanetEconomyResult = PlanetEconomyReady | PlanetEconomyFailure;