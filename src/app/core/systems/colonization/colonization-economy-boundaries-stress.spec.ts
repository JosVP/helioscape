import { describe, expect, it } from 'vitest';
import { isPlanetEconomyQuery } from '../../models/colonization-economy-query.validation';
import { isPlanetEconomyResult } from '../../models/colonization-economy-query-result.validation';
import { economyRow, intervalQuery, planetOutpost, planetQuery } from './colonization-economy-test-fixtures';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { cloudRecord, cloudTraits, freezeData, secondaryRecord } from
  './colonization-production-consumption-test-fixtures';
import { settleResourceInterval } from './colonization-reserves';

const resources = ['food', 'minerals', 'components'] as const;

describe('Plan04 accounting/display boundary stress', () => {
  it('same over-capacity facts display unchanged but settlement gates D4 for every resource', () => {
    const query = { ...planetQuery(),
      reserveStock: { food: 1_440_001, minerals: 3_600_001, components: 360_001 } };
    const before = structuredClone(query);
    const displayed = getPlanetEconomy(query);
    if (displayed.status !== 'ready') throw new Error(JSON.stringify(displayed));
    for (const resource of resources) {
      expect(displayed.reserveStock[resource]).toBe(displayed.snapshot.reserveCapacity[resource] + 1);
      expect(settleResourceInterval({ ...intervalQuery, startingStock: query.reserveStock[resource],
        annualProduction: displayed.snapshot.annualProduction[resource],
        annualConsumption: displayed.snapshot.annualConsumption[resource], additionalCosts: 2 }))
        .toEqual({ status: 'approval_required', reason: 'reserve_capacity_shrink' });
    }
    expect(getPlanetEconomy(query)).toEqual(displayed);
    expect(query).toEqual(before);
    expect(Object.isFrozen(query.reserveStock)).toBe(false);
    expect(Object.isFrozen(displayed.reserveStock)).toBe(true);
  });

  it('fractional pre-arrival interval costs/imports reconcile independently; arrivals only change current view', () => {
    const previousQuery = { ...planetQuery(), settlements: [economyRow('agriculture')],
      reserveStock: { food: 100_000, minerals: 100_000, components: 12_500 } };
    const previous = getPlanetEconomy(previousQuery);
    if (previous.status !== 'ready') throw new Error(JSON.stringify(previous));
    const costs = { food: 25_000, minerals: 25_000, components: 2_500 };
    const imports = { food: 0, minerals: 175_000, components: 15_000 };
    const ending = { food: 275_000, minerals: 0, components: 0 };
    const production = { food: 1_200_000, minerals: 0, components: 0 };
    const need = { food: 400_000, minerals: 1_000_000, components: 100_000 };
    for (const resource of resources) {
      const interval = { ...intervalQuery, annualProduction: previous.snapshot.annualProduction[resource],
        annualConsumption: previous.snapshot.annualConsumption[resource], elapsedYears: 0.25,
        startingStock: previousQuery.reserveStock[resource], additionalCosts: costs[resource] };
      const result = settleResourceInterval(interval);
      expect(result).toMatchObject({ status: 'ready', endingStock: ending[resource],
        uncoveredImports: imports[resource], wastedOutput: 0,
        intervalProduction: production[resource] * 0.25, intervalConsumption: need[resource] * 0.25 });
      expect(production[resource] * 0.25 + previousQuery.reserveStock[resource] + imports[resource])
        .toBe(need[resource] * 0.25 + costs[resource] + ending[resource]);
      expect(settleResourceInterval(interval)).toEqual(result);
    }
    const arrivals = (['mining', 'city'] as const).map(focus => {
      const row = economyRow(focus);
      return { ...row, settlement: { ...row.settlement, foundedYear: 10.25 } };
    });
    const currentQuery = { ...previousQuery, year: 10.25, reserveStock: ending,
      settlements: [...previousQuery.settlements, ...arrivals] };
    const current = getPlanetEconomy(currentQuery);
    if (current.status !== 'ready') throw new Error(JSON.stringify(current));
    expect(current.snapshot.productionCoverage).toEqual({ food: 1, minerals: 1, components: 1 });
    expect(current.reserveStock).toEqual(ending);
    // Isolated needs can dwarf the pool; neither stored goods nor 100% coverage pay these imports.
    const withOutposts = getPlanetEconomy({ ...currentQuery, outposts: [
      { ...planetOutpost, importRates: { food: 1_000_000.125, components: 2_000_000.25 } },
      { ...planetOutpost, outpost: { ...planetOutpost.outpost, id: 'second-outpost', siteId: 'second-poi',
        discoveryCompletedYear: 10.25 } }] });
    if (withOutposts.status !== 'ready') throw new Error(JSON.stringify(withOutposts));
    expect(withOutposts.snapshot).toEqual(current.snapshot);
    expect(withOutposts.reserveStock).toEqual(ending);
    expect(withOutposts.isolatedOutpostImports)
      .toEqual({ food: 7_000_002.625, minerals: 0, components: 14_000_002.625 });
    expect(getPlanetEconomy(previousQuery)).toEqual(previous);
    expect(getPlanetEconomy(freezeData(structuredClone(currentQuery)))).toEqual(current);
  });

  const base = planetQuery();
  const gatedQueries = [
    { name: 'economy', query: { ...base, economyTuning: null }, reason: 'economy_tuning' },
    { name: 'population', query: { ...base, populationTuning: null }, reason: 'population_tuning' },
    { name: 'zero fertility', query: { ...base, settlements: [economyRow('city'),
      { ...economyRow('agriculture'), characteristics: { ...economyRow('agriculture').characteristics,
        fertilityStars: 0 } }] }, reason: 'zero_fertility' },
    { name: 'secondary', query: { ...base, settlements: [economyRow('city'),
      { ...economyRow('agriculture'), settlement: secondaryRecord }] }, reason: 'secondary_potential' },
    { name: 'actual cloud', query: { ...base, planetId: 'venus', settlements: [
      { settlement: cloudRecord, characteristics: cloudTraits }], outposts: [] }, reason: 'cloud_development' },
    { name: 'isolated imports', query: { ...base, outposts: [{ outpost: planetOutpost.outpost }] },
      reason: 'outpost_import_tuning' },
  ];

  it.each(gatedQueries)('$name gate cannot hide malformed LAST outpost or publish/mutate partial totals', ({ query, reason }) => {
    expect(getPlanetEconomy(query)).toEqual({ status: 'approval_required', reason });
    const invalid = { ...query, outposts: [...query.outposts,
      { ...planetOutpost, outpost: { ...planetOutpost.outpost, planetId: query.planetId,
        id: 'malformed-last', siteId: 'malformed-poi' }, importRates: { food: 0.25, components: NaN } }] };
    const before = structuredClone(invalid);
    expect(isPlanetEconomyQuery(invalid)).toBe(false);
    const result = getPlanetEconomy(invalid);
    expect(result).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(isPlanetEconomyResult(result)).toBe(true);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.keys(result).sort()).toEqual(['reason', 'status']);
    expect(invalid).toEqual(before);
    expect(Object.isFrozen(invalid)).toBe(false);
    expect(Object.isFrozen(invalid.outposts)).toBe(false);
    expect(getPlanetEconomy(freezeData(structuredClone(invalid)))).toEqual(result);
    expect(getPlanetEconomy(query)).toEqual({ status: 'approval_required', reason });
  });
});