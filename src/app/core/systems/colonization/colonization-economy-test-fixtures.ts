import type { OutpostConsumptionQuery } from '../../models/colonization-consumption.model';
import type { PlanetEconomyQuery, PlanetEconomySettlementRow } from '../../models/colonization-economy-query.model';
import type { ResourceIntervalQuery } from '../../models/colonization-reserves.model';
import type { SettlementFocus } from '../../models/colonization-settlement.model';
import { economyTuning, outpostRecord, populationTuning, productionSettlement,
  productionTraits, productionRegionSize } from './colonization-production-consumption-test-fixtures';

export const emptyStock = { food: 0, minerals: 0, components: 0 };
export const intervalQuery: ResourceIntervalQuery = { startingStock: 0, annualProduction: 10,
  annualConsumption: 10, elapsedYears: 1, additionalCosts: 0,
  reserveCapacityConsumptionRatio: economyTuning.reserveCapacityConsumptionRatio };

/** Only synthetic identities and explicit test interval facts; rates reuse prepared JSON. */
export function economyRow(focus: SettlementFocus, population = 1_000_000, stars = 3): PlanetEconomySettlementRow {
  return { settlement: { ...productionSettlement, id: `test-${focus}`, regionId: `test-region-${focus}`,
    primaryFocus: focus, population }, regionSize: productionRegionSize(1, 'mars', `test-region-${focus}`),
    characteristics: { ...productionTraits, fertilityStars: stars,
    habitabilityStars: stars, authoredMineralsStars: stars, effectiveMineralsStars: stars } };
}

export function planetQuery(population = 1_000_000, stars = 3): PlanetEconomyQuery {
  return { planetId: 'mars', year: 10, settlements: (['agriculture', 'mining', 'city'] as const)
    .map(focus => economyRow(focus, population, stars)), reserveStock: { ...emptyStock }, outposts: [],
    economyTuning, populationTuning };
}

export const planetOutpost: OutpostConsumptionQuery = { outpost: { ...outpostRecord, planetId: 'mars' },
  importRates: { food: 0.25, components: 0.125 } };