import type { RegionCharacteristicSnapshot } from '../../models/colonization-characteristics.model';
import type { PlanetEconomyQuery } from '../../models/colonization-economy-query.model';
import type { SettlementProductionQuery } from '../../models/colonization-production.model';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import type { OrdinarySettlementRecord, SettlementFocus } from '../../models/colonization-settlement.model';
import type { SettlementTierQuery } from '../../models/colonization-tier.model';
import { ColonizationRegionSizeCatalog } from '../../services/data/colonization-region-size.catalog';
import { getCatalogRegionSize, integrationSizeTuning,
  makeRegionSizeSnapshot } from '../../testing/colonization-region-size-test-fixtures';
import { economyTuning, populationTuning, productionSettlement,
  productionTraits } from './colonization-production-consumption-test-fixtures';

export interface CatalogSizeCase {
  readonly regionSize: PreparedRegionSizeRead;
  readonly settlement: OrdinarySettlementRecord;
  readonly characteristics: RegionCharacteristicSnapshot;
  readonly expectedArea: number;
  readonly expectedMultiplier: number;
  readonly expectedCapacity: number;
}

/** Independent integral of cos(latitude), not the production area/normalization kernel.
 * Three-member groups only; the sorted middle width is their analytical median.
 * 16 saturates the upper clamp, avoiding a numerical tie at sqrt(9 / 4).
 */
export function catalogSizeCase(
  index: number, population = 4_000_000, primaryFocus: SettlementFocus = 'agriculture',
  planetId: 'mars' | 'venus' = 'mars', widths: readonly number[] = [1, 4, 16],
): CatalogSizeCase {
  const catalog = new ColonizationRegionSizeCatalog();
  catalog.loadPrepared(makeRegionSizeSnapshot(planetId, 'e2-integration', widths), integrationSizeTuning);
  const regionId = `region-${index}`;
  const width = widths[index % widths.length];
  const medianWidth = [...widths].sort((left, right) => left - right)[1];
  const unitArea = Math.PI / 180 * (Math.sin(2 * Math.PI / 180) - Math.sin(0));
  const expectedMultiplier = Math.min(1.5, Math.max(0.7, Math.sqrt(width / medianWidth)));
  const underwater = planetId === 'venus' && index >= widths.length;
  return { regionSize: getCatalogRegionSize(catalog, planetId, regionId),
    settlement: { ...productionSettlement, id: `${planetId}-${regionId}-${primaryFocus}`,
      planetId, regionId, population, primaryFocus, environment: underwater ? 'underwater' : 'surface' },
    characteristics: underwater ? { ...productionTraits, effectiveMineralsStars: 0,
      mineralReason: 'underwater', miningForbidden: true } : productionTraits,
    expectedArea: width * unitArea, expectedMultiplier,
    expectedCapacity: 750_000 * expectedMultiplier * 3 };
}

export function sizeProductionQuery(source: CatalogSizeCase): SettlementProductionQuery {
  return { settlement: source.settlement, characteristics: source.characteristics,
    regionSize: source.regionSize, economyTuning, populationTuning };
}

export function sizeEconomyQuery(source: CatalogSizeCase, year = 2050): PlanetEconomyQuery {
  return { planetId: source.settlement.planetId, year,
    settlements: [{ settlement: source.settlement, characteristics: source.characteristics,
      regionSize: source.regionSize }], economyTuning, populationTuning,
    reserveStock: { food: 0, minerals: 0, components: 0 }, outposts: [] };
}

export function sizeTierQuery(source: CatalogSizeCase): SettlementTierQuery {
  return { settlement: source.settlement, habitabilityStars: source.characteristics.habitabilityStars,
    regionSize: source.regionSize, economyTuning, populationTuning };
}