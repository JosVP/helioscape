import { describe, expect, it } from 'vitest';
import { isPlanetEconomyFailure, isPlanetEconomyResult } from './colonization-economy-query-result.validation';
import { getPlanetEconomy } from '../systems/colonization/colonization-economy-snapshot';
import { planetQuery } from '../systems/colonization/colonization-economy-test-fixtures';
import { hostileData } from '../systems/colonization/colonization-production-consumption-test-fixtures';

describe('planet economy result guards', () => {
  it('accepts existing exact signed snapshot and over-capacity display stocks', () => {
    const result = getPlanetEconomy({ ...planetQuery(100_000), reserveStock: { food: 1e9, minerals: 0, components: 0 } });
    expect(isPlanetEconomyResult(result)).toBe(true);
    if (result.status !== 'ready') throw new Error('Expected ready');
    expect(result.snapshot.annualSurplus.food).toBeLessThan(0);
    expect(result.reserveStock.food).toBeGreaterThan(result.snapshot.reserveCapacity.food);
    for (const malformed of [{ ...result, extra: 0 }, hostileData(result, 'snapshot'),
      { ...result, reserveStock: { ...result.reserveStock, food: -1 } },
      { ...result, isolatedOutpostImports: { food: 0, minerals: 1, components: 0 } },
      { ...result, snapshot: { ...result.snapshot, annualSurplus: { food: Infinity, minerals: 0, components: 0 } } },
      { ...result, snapshot: { ...result.snapshot, productionCoverage: { food: NaN, minerals: 0, components: 0 } } },
      { ...result, snapshot: { ...result.snapshot, reserveCapacity: { food: Infinity, minerals: 0, components: 0 } } }]) {
      expect(isPlanetEconomyResult(malformed)).toBe(false);
    }
  });

  it.each(['economy_tuning', 'population_tuning', 'output_modifier', 'secondary_potential',
    'region_size', 'zero_star_size_policy', 'cloud_development', 'outpost_import_tuning'])
  ('permits explicit %s approval, rejecting unknown gates or extra fields', reason => {
    expect(isPlanetEconomyFailure({ status: 'approval_required', reason })).toBe(true);
    expect(isPlanetEconomyResult({ status: 'approval_required', reason, snapshot: {} })).toBe(false);
  });

  it('failures are strict and frozen', () => {
    const invalid = getPlanetEconomy(null);
    const gated = getPlanetEconomy({ ...planetQuery(), economyTuning: null });
    expect(isPlanetEconomyFailure(invalid)).toBe(true);
    expect(isPlanetEconomyFailure(gated)).toBe(true);
    expect(Object.isFrozen(invalid)).toBe(true);
    expect(Object.isFrozen(gated)).toBe(true);
    expect(isPlanetEconomyFailure({ status: 'approval_required', reason: 'reserve_capacity_shrink' })).toBe(false);
    expect(isPlanetEconomyFailure({ status: 'rejected', reason: 'repair' })).toBe(false);
    expect(isPlanetEconomyFailure({ status: 'approval_required', reason: 'zero_fertility' })).toBe(false);
  });
});