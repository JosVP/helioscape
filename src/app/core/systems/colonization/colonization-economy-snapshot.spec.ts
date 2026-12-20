import { describe, expect, it } from 'vitest';
import type { PlanetEconomyReady } from '../../models/colonization-economy-query.model';
import { isPlanetEconomyResult } from '../../models/colonization-economy-query-result.validation';
import { isPlanetEconomySnapshot } from '../../models/colonization-economy.validation';
import { economyRow, intervalQuery, planetOutpost, planetQuery } from './colonization-economy-test-fixtures';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { economyTuning, freezeData, secondaryRecord, productionRegionSize } from './colonization-production-consumption-test-fixtures';
import { settleResourceInterval } from './colonization-reserves';

function ready(input: unknown): PlanetEconomyReady {
  const result = getPlanetEconomy(input);
  if (result.status !== 'ready') throw new Error(`Expected ready: ${JSON.stringify(result)}`);
  expect(isPlanetEconomyResult(result)).toBe(true);
  expect(isPlanetEconomySnapshot(result.snapshot)).toBe(true);
  return result;
}

describe('current planet economy snapshot', () => {
  it('three equal roles at 3 stars/Developed give exactly 100% uncapped coverage', () => {
    const { snapshot } = ready(planetQuery());
    expect(snapshot.annualProduction).toEqual({ food: 1_200_000, minerals: 3_000_000, components: 300_000 });
    expect(snapshot.annualConsumption).toEqual(snapshot.annualProduction);
    expect(snapshot.productionCoverage).toEqual({ food: 1, minerals: 1, components: 1 });
    expect(snapshot.annualSurplus).toEqual({ food: 0, minerals: 0, components: 0 });
    expect(snapshot.reserveCapacity).toEqual({ food: 1_440_000, minerals: 3_600_000, components: 360_000 });
    expect(Object.keys(snapshot).sort()).toEqual(['planetId', 'year', 'annualProduction', 'annualConsumption',
      'annualSurplus', 'productionCoverage', 'reserveCapacity'].sort());
  });

  it('Pioneers underperform with signed deficits; high stars/tier exceed 120%', () => {
    const pioneer = ready(planetQuery(100_000)).snapshot;
    expect(pioneer.productionCoverage).toEqual({ food: 0.6, minerals: 0.6, components: 0.6 });
    expect(pioneer.annualSurplus).toEqual({ food: -48_000, minerals: -120_000, components: -12_000 });
    const high = ready(planetQuery(4_000_000, 5)).snapshot;
    for (const coverage of Object.values(high.productionCoverage)) {
      expect(coverage).toBeCloseTo(1.92);
      expect(coverage).toBeGreaterThan(1.2);
    }
  });

  it('doubling population at identical tier doubles both outputs and needs', () => {
    const first = ready(planetQuery(2_000_000)).snapshot;
    const second = ready(planetQuery(4_000_000)).snapshot;
    for (const resource of ['food', 'minerals', 'components'] as const) {
      expect(second.annualProduction[resource]).toBe(first.annualProduction[resource] * 2);
      expect(second.annualConsumption[resource]).toBe(first.annualConsumption[resource] * 2);
      expect(second.productionCoverage[resource]).toBe(first.productionCoverage[resource]);
    }
  });

  it('without City, component production/coverage are zero, not an inferred focus', () => {
    const snapshot = ready({ ...planetQuery(), settlements: [economyRow('agriculture'), economyRow('mining')] }).snapshot;
    expect(snapshot.annualProduction.components).toBe(0);
    expect(snapshot.annualConsumption.components).toBe(200_000);
    expect(snapshot.productionCoverage.components).toBe(0);
  });

  it('empty world and explicitly zero needs have null coverage, never Infinity/NaN', () => {
    const empty = ready({ ...planetQuery(), settlements: [] }).snapshot;
    expect(empty.productionCoverage).toEqual({ food: null, minerals: null, components: null });
    expect(empty.annualProduction).toEqual({ food: 0, minerals: 0, components: 0 });
    const populated = ready({ ...planetQuery(), economyTuning: { ...economyTuning,
      consumptionPerResidentYear: { food: 0, minerals: 0, components: 0 } } }).snapshot;
    expect(populated.productionCoverage).toEqual(empty.productionCoverage);
    expect(populated.reserveCapacity).toEqual(empty.reserveCapacity);
    expect(populated.annualProduction.food).toBeGreaterThan(0);
  });

  it('capped ready secondary output enters aggregate once, consumption counts all residents once', () => {
    const row = { ...economyRow('agriculture'), settlement: secondaryRecord,
      regionSize: productionRegionSize() };
    const snapshot = ready({ ...planetQuery(), settlements: [row] }).snapshot;
    expect(snapshot.annualProduction).toEqual({ food: 1_200_000, minerals: 1_500_000, components: 0 });
    expect(snapshot.annualConsumption).toEqual({ food: 600_000, minerals: 1_500_000, components: 150_000 });
  });

  it('rounds aggregate annual demand up once and reserve capacity down to whole tonnes', () => {
    const tuning = { ...economyTuning, consumptionPerResidentYear: {
      food: 0.4, minerals: 0.6, components: 0.2,
    } };
    const settlements = (['agriculture', 'mining', 'city'] as const)
      .map(focus => economyRow(focus, 1));
    const snapshot = ready({ ...planetQuery(), settlements, economyTuning: tuning }).snapshot;
    expect(snapshot.annualConsumption).toEqual({ food: 2, minerals: 2, components: 1 });
    expect(snapshot.reserveCapacity).toEqual({ food: 2, minerals: 2, components: 1 });
  });

  it('outposts stay isolated imports; never dilute demand or improve ordinary coverage', () => {
    const ordinary = ready(planetQuery());
    const withOutpost = ready({ ...planetQuery(), outposts: [planetOutpost] });
    expect(withOutpost.snapshot).toEqual(ordinary.snapshot);
    expect(withOutpost.isolatedOutpostImports).toEqual({ food: 1.75, minerals: 0, components: 0.875 });
    const onlyOutposts = ready({ ...planetQuery(), settlements: [], outposts: [planetOutpost] });
    expect(onlyOutposts.snapshot.productionCoverage).toEqual({ food: null, minerals: null, components: null });
  });

  it('display preserves over-capacity stock; no storage settling, input mutation or freezing', () => {
    const input = structuredClone({ ...planetQuery(), reserveStock: { food: 9e9, minerals: 8e9, components: 7e9 } });
    const before = structuredClone(input);
    const first = ready(input);
    expect(first.reserveStock).toEqual(input.reserveStock);
    expect(first.reserveStock).not.toBe(input.reserveStock);
    expect(Object.isFrozen(input)).toBe(false);
    expect(Object.isFrozen(input.reserveStock)).toBe(false);
    expect(Object.isFrozen(input.settlements[0])).toBe(false);
    expect(first).toEqual(ready(freezeData(structuredClone(input))));
    expect(input).toEqual(before);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.snapshot)).toBe(true);
    expect(Object.isFrozen(first.reserveStock)).toBe(true);
    expect(Object.isFrozen(first.isolatedOutpostImports)).toBe(true);
    for (const key of ['annualProduction', 'annualConsumption', 'annualSurplus', 'productionCoverage', 'reserveCapacity'] as const) {
      expect(Object.isFrozen(first.snapshot[key])).toBe(true);
    }
  });

  it('pre-arrival interval uses old facts while new current display changes without replaying interval', () => {
    const previous = ready({ ...planetQuery(), settlements: [economyRow('agriculture')] });
    const foodInterval = { ...intervalQuery, annualProduction: previous.snapshot.annualProduction.food,
      annualConsumption: previous.snapshot.annualConsumption.food, elapsedYears: 1 };
    const settled = settleResourceInterval(foodInterval);
    expect(settled).toMatchObject({ status: 'ready', intervalProduction: 1_200_000,
      intervalConsumption: 400_000, endingStock: 480_000, wastedOutput: 320_000 });
    const current = ready({ ...planetQuery(), settlements: [economyRow('agriculture'), economyRow('city')],
      year: 11, reserveStock: { food: 480_000, minerals: 0, components: 0 } });
    expect(current.snapshot.annualConsumption.food).toBe(800_000);
    expect(current.snapshot.productionCoverage.food).toBe(1.5);
    expect(current.reserveStock.food).toBe(480_000);
    expect(settleResourceInterval(foodInterval)).toEqual(settled);
  });
});