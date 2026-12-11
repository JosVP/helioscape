import type { PlanetEconomyQuery } from '@app/core/models/colonization-economy-query.model';
import type { ColonyPopulationTuning } from '@app/core/models/colonization-population-tuning.model';
import type { PreparedRegionScaleFacts } from '@app/core/models/colonization-region-scale.model';
import type { RegionSizeRead } from '@app/core/models/colonization-region-size.model';
import { isPreparedRegionScaleFacts } from '@app/core/models/colonization-region-scale.validation';
import type { ColonizationPreparedDetail } from './colonization-preparation.model';

function sameFields(left: object, right: object): boolean {
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key =>
    Object.getOwnPropertyDescriptor(left, key)?.value === Object.getOwnPropertyDescriptor(right, key)?.value);
}

function sameTuning(left: ColonyPopulationTuning | null, right: ColonyPopulationTuning | null): boolean {
  return left === null || right === null ? left === right
    : left.softCapacityPerHabitabilityStar === right.softCapacityPerHabitabilityStar
      && sameFields(left.tierThresholds, right.tierThresholds) && sameFields(left.regionSize, right.regionSize);
}

/** Ordinary scale is required own data; special branches must not accept it at all. */
export function hasCoherentPreparedScale(detail: ColonizationPreparedDetail, planetId: string): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(detail, 'regionScale');
  const regionId = detail.kind === 'region' ? detail.id
    : detail.kind === 'settlement' && detail.settlement.kind === 'ordinary' ? detail.settlement.regionId : null;
  if (regionId === null) return descriptor === undefined;
  if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')
    || !isPreparedRegionScaleFacts(descriptor.value)) return false;
  const facts = descriptor.value;
  return facts.regionSize.read.planetId === planetId && facts.regionSize.read.regionId === regionId;
}

/** Call after full validation. Geography coherence is independent of local selection. */
export function hasCoherentScaleEconomy(detail: ColonizationPreparedDetail | null, query: PlanetEconomyQuery): boolean {
  const facts: PreparedRegionScaleFacts | undefined = detail?.regionScale;
  const ordinary = query.settlements.filter(row => row.settlement.kind === 'ordinary');
  const sizes = ordinary.map(row => row.regionSize);
  if (facts) sizes.push(facts.regionSize);
  const first = sizes[0];
  if (first && sizes.some(size => size.read.mapId !== first.read.mapId
    || size.purpose !== first.purpose)) return false;
  const groups = new Map<string, RegionSizeRead>();
  for (const { read } of sizes) {
    const previous = groups.get(read.groupId);
    if (previous && (previous.status !== read.status || previous.status === 'ready' && read.status === 'ready'
      && previous.medianSteradians !== read.medianSteradians)) return false;
    groups.set(read.groupId, read);
  }
  if (!facts) return true;
  if (!sameTuning(facts.populationTuning, query.populationTuning ?? null)) return false;
  return ordinary.every(row => row.regionSize.read.mapId === facts.mapId
    && row.regionSize.purpose === facts.regionSize.purpose
    && (row.regionSize.read.regionId !== facts.regionSize.read.regionId
      || sameFields(row.regionSize.read, facts.regionSize.read)));
}