import { describe, expect, it } from 'vitest';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import venusEvents from '../../../../../public/data/culture-events/colonization-venus.json';
import type { CivilizationProfiles } from '../../models/colonization-contract-config.model';
import { isRequiredCivilizationProfiles } from '../../models/colonization-contract-definitions.validation';
import { rectangleGeometry } from '../../models/colonization-region-size.spec-fixtures';
import { ColonizationRegionSizeCatalog } from '../../services/data/colonization-region-size.catalog';
import { getCatalogRegionSize, integrationSizeTuning,
  makeRegionSizeSnapshot } from '../../testing/colonization-region-size-test-fixtures';
import type { CultureEvent } from '../../models/culture-event.model';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { proposeHighlyDevelopedOccurrences } from './colonization-highly-developed';
import { evaluateColonizationMilestone } from './colonization-milestone';
import { catalogSizeCase, sizeEconomyQuery,
  sizeTierQuery } from './colonization-region-size-integration-test-fixtures';
import { getSecondaryFocusEligibility } from './colonization-secondary-focus';
import { getSettlementTier } from './colonization-tier';

const profiles = profilesJson as CivilizationProfiles;
const empty = { years: {}, queue: [] };
const template = venusEvents.find(event => event.trigger.milestoneId === 'highly_developed') as CultureEvent;
if (!template) throw new Error('Missing canonical Venus template');

describe('E2 catalog consumer gates and canonical milestone profiles', () => {
  it('uses unchanged actual profile JSON and a full three-role Mars economy', () => {
    expect(isRequiredCivilizationProfiles(profiles)).toBe(true);
    const sources = (['agriculture', 'mining', 'city'] as const)
      .map((focus, index) => catalogSizeCase(index, 4_000_000, focus));
    const query = { ...sizeEconomyQuery(sources[0]),
      settlements: sources.flatMap(source => sizeEconomyQuery(source).settlements) };
    expect(evaluateColonizationMilestone({ economy: query, isUnlocked: true,
      venusMirrorsOperational: false, venusSpin: 'unresolved', terminators: [], achievement: null }, profiles))
      .toMatchObject({ status: 'evaluated', profileId: 'mars', population: 12_000_000,
        populationTarget: 10_000_000, isEligible: true,
        conditions: Array.from({ length: 5 }, () => ({ status: 'met' })) });
  });

  it('canonical unspun Venus underwater development agrees one below/at/above scaled 40%', () => {
    for (const [index, threshold] of [[3, 630_000], [4, 900_000], [5, 1_350_000]]) {
      for (const population of [threshold - 1, threshold, threshold + 1]) {
        const source = catalogSizeCase(index, population, 'agriculture', 'venus');
        const query = sizeEconomyQuery(source);
        const result = evaluateColonizationMilestone({ economy: query, isUnlocked: true,
          venusMirrorsOperational: false, venusSpin: 'unspun', terminators: [], achievement: null }, profiles);
        if (result.status !== 'evaluated') throw new Error('Expected canonical profile evaluation');
        expect(result.populationTarget).toBe(7_000_000);
        expect(result.isEligible).toBe(false); // Population/diversity/other goods remain unmet.
        const condition = result.conditions.find(entry => entry.condition.kind === 'non_cloud_development');
        expect(condition).toMatchObject({ status: population < threshold ? 'unmet' : 'met' });
        expect(getSettlementTier(sizeTierQuery(source))).toMatchObject({ status: 'ready',
          tier: population < threshold ? 'established' : 'developed' });
      }
    }
  });

  it('incomplete actual group gates every member downstream, never accepting a partial median', () => {
    const input = makeRegionSizeSnapshot('venus');
    const catalog = new ColonizationRegionSizeCatalog();
    const missingId = 'region-5';
    catalog.loadPrepared({ ...input, map: { ...input.map,
      coverage: { type: 'geometry', geometry: rectangleGeometry(0, 0, 19, 2) },
      regions: input.map.regions.filter(region => region.id !== missingId).map(region => ({ ...region,
        neighborRegionIds: region.neighborRegionIds.filter(id => id !== missingId) })),
      boundaries: input.map.boundaries.filter(boundary => boundary.regionId !== missingId) } }, integrationSizeTuning);
    for (const index of [3, 4, 5]) {
      const source = { ...catalogSizeCase(index, 4_000_000, 'agriculture', 'venus'),
        regionSize: getCatalogRegionSize(catalog, 'venus', `region-${index}`) };
      expect(source.regionSize.read).toMatchObject({ status: 'unavailable', reason: 'missing-geometry' });
      expect(getSettlementTier(sizeTierQuery(source))).toEqual({ status: 'approval_required', reason: 'region_size' });
      const query = sizeEconomyQuery(source);
      expect(getPlanetEconomy(query)).toEqual({ status: 'approval_required', reason: 'region_size' });
      expect(proposeHighlyDevelopedOccurrences(query, empty, template)).toEqual(empty);
      const milestone = evaluateColonizationMilestone({ economy: query, isUnlocked: true,
        venusMirrorsOperational: false, venusSpin: 'unspun', terminators: [], achievement: null }, profiles);
      if (milestone.status !== 'evaluated') throw new Error('Expected unavailable condition evaluation');
      expect(milestone.isEligible).toBe(false);
      expect(milestone.conditions.find(entry => entry.condition.kind === 'non_cloud_development')?.status)
        .toBe('approval_required');
    }
    expect(getCatalogRegionSize(catalog, 'venus', 'region-0').read.status).toBe('ready');
  });

  it('malformed, missing and foreign catalog facts reject; zero stars use fixed capacity without revoking history', () => {
    const source = catalogSizeCase(0, 4_000_000, 'agriculture', 'venus');
    const query = sizeEconomyQuery(source);
    const first = proposeHighlyDevelopedOccurrences(query, empty, template);
    if (!first) throw new Error('Expected initial history');
    expect(first.years).toEqual({ [source.settlement.id]: 2050 });
    const row = query.settlements[0];
    const { regionSize: removed, ...withoutSize } = row;
    expect(removed).toBe(source.regionSize);
    const invalidRows = [withoutSize, { ...row, regionSize: undefined },
      { ...row, regionSize: catalogSizeCase(0).regionSize },
      { ...row, regionSize: catalogSizeCase(1, 4_000_000, 'agriculture', 'venus').regionSize },
      { ...row, regionSize: { ...source.regionSize, read: { ...source.regionSize.read, multiplier: NaN } } }];
    for (const invalid of invalidRows) {
      const invalidQuery = { ...query, settlements: [invalid] };
      expect(getPlanetEconomy(invalidQuery)).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(evaluateColonizationMilestone({ economy: invalidQuery, isUnlocked: true,
        venusMirrorsOperational: false, venusSpin: 'spun', terminators: [], achievement: null }, profiles))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    const zeroSource = { ...source, characteristics: { ...source.characteristics, habitabilityStars: 0 } };
    const zero = { ...sizeEconomyQuery(zeroSource), year: 2051 };
    expect(getSettlementTier(sizeTierQuery(zeroSource)))
      .toMatchObject({ status: 'ready', tier: 'highly_developed', softCapacity: 250_000 });
    expect(getPlanetEconomy(zero)).toMatchObject({ status: 'ready' });
    expect(getSecondaryFocusEligibility({ ...sizeTierQuery(zeroSource), focus: 'city', mineralsStars: 3,
      fundingConfirmed: true })).toEqual({ status: 'eligible' });
    expect(proposeHighlyDevelopedOccurrences(zero, empty, template)?.years[source.settlement.id]).toBe(2051);
    expect(proposeHighlyDevelopedOccurrences(zero, first, template)).toEqual(first);
    expect(evaluateColonizationMilestone({ economy: zero, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun',
      terminators: [], achievement: { year: 2049, profileId: 'venus_spun' } }, profiles))
      .toMatchObject({ status: 'evaluated', isEligible: false,
        achievement: { year: 2049, profileId: 'venus_spun' } });
  });
});