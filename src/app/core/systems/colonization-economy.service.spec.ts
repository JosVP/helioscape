import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ColonizationEconomyService } from './colonization-economy.service';
import { getPlanetEconomy } from './colonization/colonization-economy-snapshot';
import { planetQuery } from './colonization/colonization-economy-test-fixtures';
import { populationRegionSize } from './colonization/colonization-population-test-fixtures';

describe('stateless readonly ColonizationEconomyService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => TestBed.resetTestingModule());

  it('root provider resolves through real TestBed without game-state/data/clock dependencies', () => {
    const service = TestBed.inject(ColonizationEconomyService);
    expect(TestBed.inject(ColonizationEconomyService)).toBe(service);
    expect(service.getPlanetEconomy(planetQuery())).toEqual(getPlanetEconomy(planetQuery()));
    expect(Object.keys(service)).toEqual([]);
  });

  it('delegates unknown ready/gated/rejected inputs without reshaping or repairing facts', () => {
    const service = TestBed.inject(ColonizationEconomyService);
    const input = planetQuery();
    const before = structuredClone(input);
    // Angular bundles local ESM exports as nonconfigurable: exercise real delegation, not namespace spies.
    for (const facts of [input, { ...input, economyTuning: null }, null,
      { ...input, year: undefined }, { ...input, outposts: undefined }]) {
      expect(service.getPlanetEconomy(facts)).toEqual(getPlanetEconomy(facts));
      expect(Object.isFrozen(service.getPlanetEconomy(facts))).toBe(true);
    }
    expect(input).toEqual(before);
  });

  it('reads supplied fresh facts on every call, without cache, stock copy or year owner', () => {
    const service = TestBed.inject(ColonizationEconomyService);
    const input = { ...structuredClone(planetQuery()) };
    const first = service.getPlanetEconomy(input);
    input.reserveStock = { food: 123, minerals: 0, components: 0 };
    input.year = 11;
    const second = service.getPlanetEconomy(input);
    expect(second).toEqual(getPlanetEconomy(input));
    expect(second).not.toBe(first);
    expect(second).toMatchObject({ status: 'ready', reserveStock: { food: 123 }, snapshot: { year: 11 } });
    expect(first).toMatchObject({ status: 'ready', reserveStock: { food: 0 }, snapshot: { year: 10 } });
    expect(service.getPlanetEconomy(null)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(service.getPlanetEconomy({ ...input, economyTuning: null }))
      .toEqual({ status: 'approval_required', reason: 'economy_tuning' });
    expect(Object.keys(service)).toEqual([]);
  });

  it('passes fresh size facts through unchanged and rejects foreign region identity', () => {
    const service = TestBed.inject(ColonizationEconomyService), query = planetQuery(4_000_000, 5);
    for (const [multiplier, coverage] of [[1, 1.92], [1.5, 1.6]]) {
      const facts = { ...query, settlements: query.settlements.map(row => ({ ...row,
        regionSize: populationRegionSize(multiplier, 'mars', row.regionSize.read.regionId) })) };
      expect(service.getPlanetEconomy(facts)).toEqual(getPlanetEconomy(facts));
      expect(service.getPlanetEconomy(facts)).toMatchObject({ status: 'ready',
        snapshot: { productionCoverage: { food: coverage } } });
    }
    expect(service.getPlanetEconomy({ ...query, settlements: [{ ...query.settlements[0],
      regionSize: populationRegionSize(1, 'mars', 'foreign') }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});