import { describe, expect, it } from 'vitest';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { getNaturalGrowthIncrement } from './colonization-natural-growth';
import { naturalGrowthFixture } from './colonization-population-test-fixtures';
import { catalogSizeCase, sizeEconomyQuery,
  sizeTierQuery } from './colonization-region-size-integration-test-fixtures';
import { settleResourceInterval } from './colonization-reserves';
import { allocatePopulationIncrement } from './colonization-secondary-focus';

describe('E2 catalog growth and independently supplied historical intervals', () => {
  it('all focuses use approved capacity pressure with precise positive progress beyond capacity', () => {
    for (const index of [0, 1, 2]) {
      const source = catalogSizeCase(index);
      for (const population of [1, 100_000, 4_000_000, 40_000_000]) {
        const expectedRate = 0.005 * (0.65 + 0.1 * 3)
          / (1 + Math.sqrt(population / source.expectedCapacity));
        for (const primaryFocus of ['agriculture', 'mining', 'city'] as const) {
          const growth = getNaturalGrowthIncrement({ kind: 'ordinary', planetId: 'mars',
            regionId: source.settlement.regionId, regionSize: source.regionSize, population,
            primaryFocus, habitabilityStars: 3, populationTuning: sizeTierQuery(source).populationTuning,
            growthTuning: naturalGrowthFixture });
          if (growth.status !== 'proposed') throw new Error('Expected fractional growth');
          expect(growth.softCapacity).toBeCloseTo(source.expectedCapacity, 7);
          expect(growth.annualGrowthRate).toBeCloseTo(expectedRate, 15);
          expect(growth.increment).toBeCloseTo(population * expectedRate, 9);
          expect(growth.increment).toBeGreaterThan(0);
          if (population === 1) expect(growth.increment).toBeLessThan(1);
        }
      }
    }
  });

  it('catalog shrink retains actual whole residents through a JSON test-only carry checkpoint', () => {
    const large = catalogSizeCase(2, 4_000_000);
    const saved = { settlement: large.settlement, growthRemainder: 0.875 };
    const restored: typeof saved = JSON.parse(JSON.stringify(saved));
    const small = catalogSizeCase(0);
    const query = { kind: 'ordinary', planetId: 'mars', regionId: small.settlement.regionId,
      regionSize: small.regionSize, population: restored.settlement.population,
      primaryFocus: restored.settlement.primaryFocus, habitabilityStars: 1,
      populationTuning: sizeTierQuery(small).populationTuning, growthTuning: naturalGrowthFixture };
    const growth = getNaturalGrowthIncrement(query);
    if (growth.status !== 'proposed') throw new Error('Expected retained-population proposal');
    expect(growth.softCapacity).toBe(525_000);
    const expected = 4_000_000 * 0.005 * 0.75 / (1 + Math.sqrt(4_000_000 / 525_000));
    expect(growth.increment).toBeCloseTo(expected, 9);
    const accrued = restored.growthRemainder + growth.increment;
    const credit = Math.floor(accrued);
    const allocated = allocatePopulationIncrement({ settlement: restored.settlement,
      increment: credit, fundingConfirmed: true });
    if (allocated.status !== 'applied') throw new Error('Expected whole-resident credit');
    expect(allocated.settlement.population).toBe(4_000_000 + Math.floor(0.875 + expected));
    expect(allocated.settlement.population).toBeGreaterThan(restored.settlement.population);
    expect(accrued - credit).toBeGreaterThanOrEqual(0);
    expect(accrued - credit).toBeLessThan(1);
    expect(restored).toEqual(saved);
    expect(getNaturalGrowthIncrement(query)).toEqual(growth);
    // The JSON envelope is a test checkpoint, not SerializedGameState or a new save field.
  });

  it('closing births/arrivals and forecast reads cannot rewrite opening output, need or interval reserves', () => {
    const openingSource = catalogSizeCase(2, 1_000_000);
    const openingQuery = sizeEconomyQuery(openingSource, 2050);
    const original = structuredClone(openingQuery);
    const opening = getPlanetEconomy(openingQuery);
    if (opening.status !== 'ready') throw new Error('Expected historical opening economy');
    expect(opening.snapshot).toMatchObject({ annualProduction: { food: 960_000 },
      annualConsumption: { food: 400_000 }, reserveCapacity: { food: 480_000 } });
    const intervalQuery = { startingStock: 100_000,
      annualProduction: opening.snapshot.annualProduction.food,
      annualConsumption: opening.snapshot.annualConsumption.food, elapsedYears: 1,
      additionalCosts: 0, reserveCapacityConsumptionRatio: 1.2 };
    const interval = settleResourceInterval(intervalQuery);
    expect(interval).toMatchObject({ status: 'ready', intervalProduction: 960_000,
      intervalConsumption: 400_000, intervalNet: 560_000, endingStock: 480_000, wastedOutput: 180_000 });
    // Two independently authored closing increments, not a fictional annual coordinator.
    const birth = allocatePopulationIncrement({ settlement: openingSource.settlement,
      increment: 1_000, fundingConfirmed: true });
    if (birth.status !== 'applied') throw new Error('Expected supplied closing births');
    const arrival = allocatePopulationIncrement({ settlement: birth.settlement,
      increment: 899_000, fundingConfirmed: true });
    if (arrival.status !== 'applied') throw new Error('Expected supplied closing arrivals');
    const currentSource = { ...catalogSizeCase(0), settlement: { ...arrival.settlement, regionId: 'region-0' } };
    const current = getPlanetEconomy(sizeEconomyQuery(currentSource, 2051));
    const forecast = getPlanetEconomy(sizeEconomyQuery({ ...currentSource,
      characteristics: { ...currentSource.characteristics, habitabilityStars: 5 } }, 2052));
    expect(current).toMatchObject({ status: 'ready', snapshot: {
      annualProduction: { food: 2_736_000 }, annualConsumption: { food: 760_000 } } });
    expect(forecast).toMatchObject({ status: 'ready', snapshot: {
      annualProduction: { food: 2_280_000 }, annualConsumption: { food: 760_000 } } });
    expect(getPlanetEconomy(openingQuery)).toEqual(opening);
    expect(settleResourceInterval(intervalQuery)).toEqual(interval);
    expect(openingQuery).toEqual(original);
  });

  it('smaller capacity reads and settlement retain supplied stock and waste surplus', () => {
    const source = catalogSizeCase(0, 100_000);
    const reserveStock = { food: 500_000, minerals: 0, components: 0 };
    const query = { ...sizeEconomyQuery(source), reserveStock };
    const before = structuredClone(query);
    const economy = getPlanetEconomy(query);
    expect(economy).toMatchObject({ status: 'ready', reserveStock,
      snapshot: { reserveCapacity: { food: 48_000 } } });
    expect(settleResourceInterval({ startingStock: 500_000, annualProduction: 72_000,
      annualConsumption: 40_000, elapsedYears: 1, additionalCosts: 0,
      reserveCapacityConsumptionRatio: 1.2 }))
      .toMatchObject({ status: 'ready', capacity: 48_000, endingStock: 500_000,
        uncoveredImports: 0, wastedOutput: 32_000 });
    expect(query).toEqual(before);
  });
});