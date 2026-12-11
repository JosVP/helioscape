import type { PreparedRegionSizeRead, SampleRegionSizeSnapshot } from '../models/colonization-region-size-catalog.model';
import type { RegionNormalizationGroupId, RegionSizePlanetId } from '../models/colonization-region-size.model';
import { rectangleGeometry } from '../models/colonization-region-size.spec-fixtures';
import { ColonizationRegionSizeCatalog } from '../services/data/colonization-region-size.catalog';
import { sizeSnapshot } from '../services/data/colonization-region-size.catalog.spec-fixtures';
import { authoredPopulationTuning } from '../systems/colonization/colonization-population-test-fixtures';

export const integrationSizeTuning = authoredPopulationTuning.regionSize;

/** Synthetic preparation only. Complete authored membership, not trait-derived grouping.
 * Bounds are [0, sum(widths)] × [south, north] on Mars; Venus repeats widths
 * contiguously, so bounds are [0, 2 * sum(widths)] × [south, north].
 * Analytical member area is sphericalBandArea(west, south, east, north).
 */
export function makeRegionSizeSnapshot(
  planetId: RegionSizePlanetId = 'mars', mapId = 'integration-map',
  widths: readonly number[] = [1, 4, 9], south = 0, north = 2,
): SampleRegionSizeSnapshot {
  const base = sizeSnapshot(planetId, mapId);
  const groupIds: readonly RegionNormalizationGroupId[] = planetId === 'mars'
    ? ['mars-surface-coastal'] : ['venus-surface-coastal', 'venus-underwater'];
  if (widths.length === 0 || widths.some(width => !Number.isFinite(width) || width <= 0)
    || !Number.isFinite(south) || !Number.isFinite(north) || south < -90 || north > 90 || south >= north) {
    throw new TypeError('Invalid synthetic region bounds');
  }
  const repeatedWidths = groupIds.flatMap(() => [...widths]);
  const edges = [0];
  for (const width of repeatedWidths) edges.push(edges[edges.length - 1] + width);
  const east = edges[edges.length - 1];
  // Canonical mapped edges cannot exceed 180 degrees; no silent seam repair.
  if (east > 180) throw new TypeError('Synthetic longitude span exceeds 180 degrees');
  const ids = repeatedWidths.map((_, index) => `region-${index}`);
  const memberships = groupIds.flatMap(groupId => {
    const offset = groupIds.indexOf(groupId) * widths.length;
    return widths.map((_, index) => ({ mapId, planetId, regionId: ids[offset + index], groupId }));
  });
  return { ...base,
    roster: { mapId, planetId, ordinaryRegionIds: ids, memberships,
      groups: groupIds.map((id, index) => ({ id, mapId, planetId,
        regionIds: ids.slice(index * widths.length, (index + 1) * widths.length) })) },
    map: { ...base.map,
      coverage: { type: 'geometry', geometry: rectangleGeometry(0, south, east, north) },
      regions: ids.map((id, index) => ({ ...base.map.regions[0], id, name: id,
        category: planetId === 'venus' && index >= widths.length ? 'shallow_water' : 'surface',
        neighborRegionIds: [ids[index - 1], ids[index + 1]].filter((neighbor): neighbor is string =>
          neighbor !== undefined) })),
      boundaries: ids.map((id, index) => ({ id, regionId: id,
        geometry: rectangleGeometry(edges[index], south, edges[index + 1], north),
        interiorAnchor: [(edges[index] + edges[index + 1]) / 2, (south + north) / 2] })),
      unassigned: [] },
  };
}

export function getCatalogRegionSize(
  catalog: ColonizationRegionSizeCatalog, planetId: RegionSizePlanetId, regionId: string,
): PreparedRegionSizeRead {
  const result = catalog.getRegionSize(planetId, regionId);
  if (result === undefined) throw new Error(`Missing prepared size: ${planetId}/${regionId}`);
  return result;
}