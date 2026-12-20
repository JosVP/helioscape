import { describe, expect, it } from 'vitest';
import { isPlanetEconomyResult } from '../../models/colonization-economy-query-result.validation';
import { isPlanetEconomySnapshot } from '../../models/colonization-economy.validation';
import { isProductionPreparationFailure, isSettlementProductionResult } from '../../models/colonization-production-result.validation';
import { isConsumptionPreparationFailure } from '../../models/colonization-consumption-result.validation';
import { isResourceIntervalFailure } from '../../models/colonization-reserves-result.validation';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { economyRow, planetOutpost, planetQuery } from './colonization-economy-test-fixtures';
import { cloudRecord, cloudTraits, economyTuning, secondaryRecord, productionRegionSize } from
  './colonization-production-consumption-test-fixtures';

const precision = { status: 'rejected', reason: 'arithmetic_precision' };
const overflow = { status: 'rejected', reason: 'arithmetic_overflow' };
const agriculture = economyRow('agriculture');
const zeroHabitability = { ...agriculture, characteristics: { ...agriculture.characteristics, habitabilityStars: 0 } };
const overflowingOutpost = { ...planetOutpost, outpost: { ...planetOutpost.outpost, population: 2 },
  importRates: { food: Number.MAX_VALUE, components: 0 } };

describe('Plan04 rejection precedence and strict result semantics', () => {
  it.each([
    { ...planetQuery(), settlements: [zeroHabitability] },
    { ...planetQuery(), populationTuning: null },
    { ...planetQuery(), economyTuning: null },
    { ...planetQuery(), settlements: [{ ...agriculture, settlement: secondaryRecord, regionSize: productionRegionSize() }] },
    { ...planetQuery(), planetId: 'venus', settlements: [{ settlement: cloudRecord, characteristics: cloudTraits,
      regionSize: productionRegionSize(1, 'venus') }],
      outposts: [], reserveStock: { food: 0, minerals: 0, components: 0 } },
  ])('an independently tuned late outpost rejects before provisional approval %j', query => {
    const result = getPlanetEconomy({ ...query, outposts: [{ ...overflowingOutpost,
      outpost: { ...overflowingOutpost.outpost, planetId: query.planetId } }] });
    expect(result).toEqual(overflow);
    expect(Object.isFrozen(result)).toBe(true);
    expect(isPlanetEconomyResult(result)).toBe(true);
    expect(Object.keys(result).sort()).toEqual(['reason', 'status']);
  });

  it('omitted top-level dependencies do not hide independently tuned imports', () => {
    const { economyTuning: unusedEconomy, populationTuning: unusedPopulation, ...query } = planetQuery();
    expect(unusedEconomy).toBeDefined();
    expect(unusedPopulation).toBeDefined();
    expect(getPlanetEconomy({ ...query, outposts: [overflowingOutpost] })).toEqual(overflow);
  });

  it('an untuned first outpost does not hide a later tuned outpost overflow', () => {
    expect(getPlanetEconomy({ ...planetQuery(), outposts: [{ outpost: planetOutpost.outpost },
      { ...overflowingOutpost, outpost: { ...overflowingOutpost.outpost, id: 'late', siteId: 'late-site' } }] }))
      .toEqual(overflow);
  });

  it('consumption remains evaluable when missing population tuning gates production', () => {
    const row = { ...zeroHabitability, settlement: { ...zeroHabitability.settlement, population: 2 } };
    expect(getPlanetEconomy({ ...planetQuery(), settlements: [row],
      populationTuning: null,
      economyTuning: { ...economyTuning,
        consumptionPerResidentYear: { food: Number.MAX_VALUE, minerals: 0, components: 0 } } })).toEqual(overflow);
  });

  it('a gated first row does not hide later production arithmetic rejection', () => {
    const later = { ...economyRow('city'), settlement: { ...economyRow('city').settlement, population: 2 } };
    expect(getPlanetEconomy({ ...planetQuery(), settlements: [zeroHabitability, later], economyTuning: {
      ...economyTuning, productionPerResidentYear: { food: 0, minerals: 0, components: Number.MAX_VALUE } } }))
      .toEqual(overflow);
  });

  it('positive isolated imports cannot disappear in aggregate behind an earlier gate', () => {
    const small = { ...planetOutpost, outpost: { ...planetOutpost.outpost, id: 'small', siteId: 'small-site', population: 1 },
      importRates: { food: 1e-20, components: 0 } };
    const big = { ...planetOutpost, outpost: { ...planetOutpost.outpost, population: 1 },
      importRates: { food: 1, components: 0 } };
    for (const outposts of [[big, small], [small, big]]) {
      expect(getPlanetEconomy({ ...planetQuery(), settlements: [zeroHabitability], outposts })).toEqual(precision);
    }
  });

  it('whole-unit support demand does not underflow reserve capacity', () => {
    expect(getPlanetEconomy({ ...planetQuery(), settlements: [{ ...zeroHabitability,
      settlement: { ...zeroHabitability.settlement, population: 1 } }], economyTuning: { ...economyTuning,
      consumptionPerResidentYear: { food: Number.MIN_VALUE, minerals: 0, components: 0 },
      reserveCapacityConsumptionRatio: 0.5 } })).toMatchObject({ status: 'ready',
        snapshot: { annualConsumption: { food: 1 }, reserveCapacity: { food: 0 } } });
  });

  it('missing tier tuning gates internally derived D3, never accepts supplied potential', () => {
    const row = { ...agriculture, settlement: secondaryRecord, regionSize: productionRegionSize() };
    expect(getPlanetEconomy({ ...planetQuery(), populationTuning: null, settlements: [row] }))
      .toEqual({ status: 'approval_required', reason: 'population_tuning' });
    expect(getPlanetEconomy({ ...planetQuery(), populationTuning: null, settlements: [{
      ...row,
      secondaryRegionalPotential: { focus: 'mining', fullRoleProductionPerYear: Number.MIN_VALUE } }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('new production result guard rejects a forged sum that absorbed positive secondary output', () => {
    expect(isSettlementProductionResult({ status: 'ready', tier: 'developed',
      annualProduction: { food: 1, minerals: 0, components: 0 },
      primaryAnnualProduction: { food: 1, minerals: 0, components: 0 },
      secondaryAnnualProduction: { food: 1e-20, minerals: 0, components: 0 } })).toBe(false);
  });

  it('new guard rejects forged surplus/coverage; legacy shape guard remains unchanged', () => {
    const result = getPlanetEconomy({ ...planetQuery(), settlements: [] });
    if (result.status !== 'ready') throw new Error(JSON.stringify(result));
    const forged = { ...result, snapshot: { ...result.snapshot,
      annualSurplus: { ...result.snapshot.annualSurplus, food: 99 },
      productionCoverage: { ...result.snapshot.productionCoverage, food: 1 } } };
    expect(isPlanetEconomySnapshot(forged.snapshot)).toBe(true);
    expect(isPlanetEconomyResult(forged)).toBe(false);
    expect(isPlanetEconomyResult({ ...forged, snapshot: { ...forged.snapshot,
      annualSurplus: result.snapshot.annualSurplus } })).toBe(false);
    expect(isPlanetEconomyResult({ ...forged, snapshot: { ...forged.snapshot,
      productionCoverage: result.snapshot.productionCoverage } })).toBe(false);
  });

  it('new guard requires actual finite coverage for positive need, not null or clamped ratios', () => {
    const result = getPlanetEconomy(planetQuery());
    if (result.status !== 'ready') throw new Error(JSON.stringify(result));
    for (const coverage of [null, 0, 0.5, 1.2]) {
      expect(isPlanetEconomyResult({ ...result, snapshot: { ...result.snapshot,
        productionCoverage: { ...result.snapshot.productionCoverage, food: coverage } } })).toBe(false);
    }
    expect(isPlanetEconomyResult(result)).toBe(true);
  });

  it('new guard rejects forged zero coverage from positive underflowing division', () => {
    const result = getPlanetEconomy({ ...planetQuery(), settlements: [] });
    if (result.status !== 'ready') throw new Error(JSON.stringify(result));
    const snapshot = { ...result.snapshot, annualProduction: { ...result.snapshot.annualProduction, food: Number.MIN_VALUE },
      annualConsumption: { ...result.snapshot.annualConsumption, food: Number.MAX_VALUE },
      annualSurplus: { ...result.snapshot.annualSurplus, food: -Number.MAX_VALUE },
      productionCoverage: { ...result.snapshot.productionCoverage, food: 0 } };
    expect(isPlanetEconomySnapshot(snapshot)).toBe(true);
    expect(isPlanetEconomyResult({ ...result, snapshot })).toBe(false);
  });

  it('stock above capacity remains display-valid; no tuning ratio is invented in result guard', () => {
    const result = getPlanetEconomy({ ...planetQuery(), reserveStock: { food: 1e30, minerals: 1e30, components: 1e30 } });
    expect(result.status).toBe('ready');
    expect(isPlanetEconomyResult(result)).toBe(true);
  });

  it.each([isProductionPreparationFailure, isConsumptionPreparationFailure, isResourceIntervalFailure,
    isPlanetEconomyResult])('strict failure guards accept only the explicit precision reason', guard => {
    expect(guard(precision)).toBe(true);
    expect(guard({ ...precision, reason: 'precision' })).toBe(false);
    expect(guard({ ...precision, extra: 0 })).toBe(false);
    expect(guard({ ...precision, status: 'approval_required' })).toBe(false);
  });
});