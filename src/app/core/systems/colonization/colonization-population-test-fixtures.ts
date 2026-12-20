import authored from '../../../../../public/data/colonization/economy.json';
import authoredGrowth from '../../../../../public/data/colonization/natural-growth.json';
import { isColonyPopulationTuning } from '../../models/colonization-economy.validation';
import type { NaturalGrowthQuery } from '../../models/colonization-natural-growth.model';
import { isColonyNaturalGrowthTuning } from '../../models/colonization-natural-growth.validation';
import type { OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import type { OrdinaryTierQuery } from '../../models/colonization-tier.model';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import type { RegionSizePlanetId } from '../../models/colonization-region-size.model';

if (!isColonyPopulationTuning(authored.population)) throw new Error('Invalid authored population tuning fixture');
export const authoredPopulationTuning = authored.population;

/** Synthetic descriptive size facts only, never authored production geography. */
export function populationRegionSize(
  multiplier = 1, planetId: RegionSizePlanetId = 'mars', regionId = 'region',
): PreparedRegionSizeRead {
  return { purpose: 'sample', read: { status: 'ready', mapId: 'population-test-map', planetId, regionId,
    groupId: planetId === 'mars' ? 'mars-surface-coastal' : 'venus-surface-coastal',
    steradians: 1, medianSteradians: 1, multiplier, category: 'medium' } };
}

export const tierFixture: OrdinaryTierQuery = {
  planetId: 'mars', regionId: 'region', regionSize: populationRegionSize(),
  population: 100_000, habitabilityStars: 3,
  populationTuning: authoredPopulationTuning, economyTuning: authored.economy,
};

if (!isColonyNaturalGrowthTuning(authoredGrowth)) throw new Error('Invalid authored growth tuning fixture');
/** Explicit prepared JSON tuning; not registered with the live prototype. */
export const naturalGrowthFixture = authoredGrowth;

export const growthFixture: NaturalGrowthQuery = {
  planetId: 'mars', regionId: 'region', regionSize: populationRegionSize(),
  kind: 'ordinary', population: 100_000, habitabilityStars: 3, primaryFocus: 'agriculture',
  populationTuning: authoredPopulationTuning, growthTuning: naturalGrowthFixture,
};

export const ordinaryFixture: OrdinarySettlementRecord = {
  kind: 'ordinary', id: 'ordinary-test', name: 'Test', planetId: 'mars', population: 100_000,
  regionId: 'test-region', environment: 'surface', primaryFocus: 'agriculture',
  foundedYear: 1, secondaryFocus: null,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
};

/** Hostile descriptor fixtures must reject without executing the getter. */
export function withHostileProperty(source: object, key: string, accessor: boolean): object {
  const result = { ...source };
  Object.defineProperty(result, key, accessor
    ? { enumerable: true, get: (): never => { throw new Error('Getter must not execute'); } }
    : { enumerable: false, value: 1 });
  return result;
}