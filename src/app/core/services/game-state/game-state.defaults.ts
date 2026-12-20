import type { EuropaState, MercuryMinerState, ResourceStore } from '@app/core/models';
import economyJson from '../../../../../public/data/colonization/economy.json';

export const INITIAL_YEAR = 2033;
export const DEFAULT_COLONY_RESEARCH_SLOT_POPULATION_THRESHOLD = 50_000;
export const INITIAL_RESOURCES: Readonly<ResourceStore> = {
  commonOre: 0, rareMetals: 0, polarVolatiles: 0,
};
export const INITIAL_DYSON_REPLENISHMENT_TARGETS: Readonly<ResourceStore> =
  Object.freeze({ ...economyJson.dysonFunding.replenishmentTargets });
export const INITIAL_MINERS: Readonly<MercuryMinerState> = { poolCount: 0, assignments: {} };
export const INITIAL_RESERVATIONS: Readonly<ResourceStore> = {
  commonOre: 0, rareMetals: 0, polarVolatiles: 0,
};
export const INITIAL_EUROPA: Readonly<EuropaState> = {
  missionAuthorised: false,
  impactYear: 0,
  impacted: false,
  lifeConfirmed: false,
  venusSolarDayResult: 0,
  venusOceanCoverageResult: 0,
};
