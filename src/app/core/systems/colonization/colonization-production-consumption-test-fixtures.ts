import authored from '../../../../../public/data/colonization/economy.json';
import { isColonyPopulationTuning } from '../../models/colonization-economy.validation';
import type { RegionCharacteristicSnapshot } from '../../models/colonization-characteristics.model';
import type { ColonyEconomyTuning } from '../../models/colonization-economy-tuning.model';
import type { RoleProductionQuery, SettlementProductionQuery } from '../../models/colonization-production.model';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import type { ResearchOutpostRecord, TerminatorCityRecord } from '../../models/colonization-site.model';
import { createTerminatorPropulsionState } from './terminator-propulsion.reducer';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import type { RegionSizePlanetId } from '../../models/colonization-region-size.model';
import { populationRegionSize } from './colonization-population-test-fixtures';

/** Synthetic envelope with production record identity; no live geography authority. */
export function productionRegionSize(
  multiplier = 1, planetId: RegionSizePlanetId = 'mars', regionId = 'test-region',
): PreparedRegionSizeRead {
  return populationRegionSize(multiplier, planetId, regionId);
}

export const economyTuning: ColonyEconomyTuning = authored.economy;
if (!isColonyPopulationTuning(authored.population)) throw new Error('Invalid authored population tuning fixture');
export const populationTuning = authored.population;
export const productionTraits: RegionCharacteristicSnapshot = { fertilityStars: 3, habitabilityStars: 3,
  authoredMineralsStars: 3, effectiveMineralsStars: 3, mineralReason: 'authored', miningForbidden: false };

/** Synthetic identities only: no live sites, unlocks, policy or defaults are authored here. */
export const productionSettlement: OrdinarySettlementRecord = { kind: 'ordinary', id: 'test-producer',
  name: 'Test', planetId: 'mars', regionId: 'test-region', environment: 'surface',
  population: 1_000_000, primaryFocus: 'agriculture', foundedYear: 1, secondaryFocus: null,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };

export const productionQuery: SettlementProductionQuery = { settlement: productionSettlement,
  characteristics: productionTraits, regionSize: productionRegionSize(), economyTuning, populationTuning };

export const roleQuery: RoleProductionQuery = { assignedPopulation: 1_000_000, focus: 'agriculture',
  matchingStars: 3, outputModifier: 1, economyTuning };

export const cloudRecord: CloudSettlementRecord = { kind: 'cloud', id: 'test-cloud', name: 'Test Cloud',
  planetId: 'venus', population: 1_000_000, siteId: 'test-cloud-site', primaryFocus: 'city', foundedYear: 1,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };

export const cloudTraits: RegionCharacteristicSnapshot = { fertilityStars: 3, habitabilityStars: 3,
  authoredMineralsStars: 0, effectiveMineralsStars: 0, mineralReason: 'engineered_cloud_site', miningForbidden: true };

export const underwaterRecord: OrdinarySettlementRecord = { ...productionSettlement,
  planetId: 'venus', environment: 'underwater' };
export const underwaterTraits: RegionCharacteristicSnapshot = { ...productionTraits,
  effectiveMineralsStars: 0, mineralReason: 'underwater', miningForbidden: true };

export const secondaryRecord: OrdinarySettlementRecord = { ...productionSettlement, population: 1_500_000,
  secondaryFocus: { focus: 'mining', activationPrimaryPopulation: 1_000_000,
    assignedPopulation: 500_000, splitRemainder: 0 } };
export const activatedRecord: OrdinarySettlementRecord = { ...productionSettlement,
  secondaryFocus: { focus: 'mining', activationPrimaryPopulation: 1_000_000,
    assignedPopulation: 0, splitRemainder: 0 } };

export const outpostRecord: ResearchOutpostRecord = { kind: 'outpost', id: 'test-outpost', name: 'Test Outpost',
  planetId: 'jupiter', population: 7, siteId: 'test-poi', establishedYear: 1,
  findings: [
    { id: 'initial-finding', cultureEventId: 'initial-event', dueYear: 2, completedYear: null },
    { id: 'follow-up', cultureEventId: 'follow-up-event', dueYear: 3, completedYear: null },
  ],
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
export const terminatorRecord: TerminatorCityRecord = { kind: 'terminator', id: 'test-terminator', name: 'Test Ring',
  planetId: 'venus', population: 7, routeId: 'test-route', commissionedYear: 1, expansionModules: 0,
  propulsion: createTerminatorPropulsionState(1, () => 0.5),
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };

export function hostileData(source: object, key: string, accessor = true): object {
  const result = { ...source };
  Object.defineProperty(result, key, accessor
    ? { enumerable: true, get: (): never => { throw new Error('Getter must not execute'); } }
    : { enumerable: false, value: 1 });
  return result;
}

export function freezeData<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(freezeData);
    Object.freeze(value);
  }
  return value;
}