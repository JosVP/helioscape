import type { EuropaState, MercuryMinerState, ResourceStore } from '@app/core/models';

export const INITIAL_YEAR = 2033;
export const DEFAULT_COLONY_RESEARCH_SLOT_POPULATION_THRESHOLD = 50_000;
export const INITIAL_RESOURCES: Readonly<ResourceStore> = {
  commonOre: 0, rareMetals: 0, polarVolatiles: 0,
};
export const INITIAL_MINERS: Readonly<MercuryMinerState> = { poolCount: 3, assignments: {} };
export const INITIAL_RESERVATIONS: Readonly<ResourceStore> = {
  commonOre: 0, rareMetals: 0, polarVolatiles: 0,
};
export const INITIAL_EUROPA: Readonly<EuropaState> = {
  missionAuthorised: false,
  impactYear: 0,
  impacted: false,
  lifeConfirmed: false,
  venusSolarDayResult: 0,
};
