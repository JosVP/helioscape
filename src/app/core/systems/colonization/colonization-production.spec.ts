import { describe, expect, it } from 'vitest';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { SettlementFocus } from '../../models/colonization-settlement.model';
import { getSettlementConsumption } from './colonization-consumption';
import { getSettlementProduction } from './colonization-production';
import { cloudRecord, cloudTraits, economyTuning, freezeData, populationTuning, productionQuery, productionRegionSize,
  productionSettlement, productionTraits, terminatorRecord, underwaterRecord,
  underwaterTraits, outpostRecord } from './colonization-production-consumption-test-fixtures';

function combinedProduction(population: number, stars: number): ColonyResourceAmounts {
  const result = { food: 0, minerals: 0, components: 0 };
  for (const focus of ['agriculture', 'mining', 'city'] as const) {
    const output = getSettlementProduction({ ...productionQuery,
      settlement: { ...productionSettlement, population, primaryFocus: focus },
      characteristics: { ...productionTraits, fertilityStars: stars, habitabilityStars: stars,
        authoredMineralsStars: stars, effectiveMineralsStars: stars } });
    expect(output.status).toBe('ready');
    if (output.status !== 'ready') throw new Error('Expected production');
    result.food += output.annualProduction.food;
    result.minerals += output.annualProduction.minerals;
    result.components += output.annualProduction.components;
  }
  return result;
}

describe('prepared settlement production', () => {
  it('three equal populations at 3 stars/Developed exactly meet combined resident needs', () => {
    const produced = combinedProduction(1_000_000, 3);
    const needs = getSettlementConsumption({ settlement: { ...productionSettlement, population: 3_000_000 }, economyTuning });
    expect(needs).toEqual({ status: 'ready', annualConsumption: produced });
    expect(produced).toEqual({ food: 1_200_000, minerals: 3_000_000, components: 300_000 });
    expect(getSettlementProduction(productionQuery)).toMatchObject({ status: 'ready', tier: 'developed' });
  });

  it('Pioneers underperform rather than receiving an automatic role or score', () => {
    const produced = combinedProduction(100_000, 3);
    expect(produced).toEqual({ food: 72_000, minerals: 180_000, components: 18_000 });
    expect(getSettlementProduction({ ...productionQuery,
      settlement: { ...productionSettlement, population: 100_000 } })).toMatchObject({ tier: 'pioneer' });
    expect(produced.food / (300_000 * economyTuning.consumptionPerResidentYear.food)).toBe(0.6);
  });

  it('5 stars/Highly Developed exceed 120% in arithmetic, not display rounding', () => {
    const produced = combinedProduction(4_000_000, 5);
    expect(getSettlementProduction({ ...productionQuery,
      settlement: { ...productionSettlement, population: 4_000_000 },
      characteristics: { ...productionTraits, habitabilityStars: 5 } })).toMatchObject({ tier: 'highly_developed' });
    for (const resource of ['food', 'minerals', 'components'] as const) {
      const coverage = produced[resource] / (12_000_000 * economyTuning.consumptionPerResidentYear[resource]);
      expect(coverage).toBeCloseTo(1.92);
      expect(coverage).toBeGreaterThan(1.2);
    }
  });

  it.each<SettlementFocus>(['agriculture', 'mining', 'city'])('only %s corresponding resource is produced', focus => {
    const produced = getSettlementProduction({ ...productionQuery,
      settlement: { ...productionSettlement, primaryFocus: focus },
      characteristics: { ...productionTraits, fertilityStars: 1, authoredMineralsStars: 5, effectiveMineralsStars: 5 } });
    const expected = focus === 'agriculture' ? { food: 480_000, minerals: 0, components: 0 }
      : focus === 'mining' ? { food: 0, minerals: 4_800_000, components: 0 }
        : { food: 0, minerals: 0, components: 300_000 };
    expect(produced).toMatchObject({ status: 'ready', annualProduction: expected });
  });

  it('zero minerals is ready zero; no one-star fallback', () => {
    expect(getSettlementProduction({ ...productionQuery,
      settlement: { ...productionSettlement, primaryFocus: 'mining' },
      characteristics: { ...productionTraits, authoredMineralsStars: 0, effectiveMineralsStars: 0 } }))
      .toMatchObject({ status: 'ready', annualProduction: { food: 0, minerals: 0, components: 0 } });
  });

  it('doubling residents at the same tier doubles full settlement production and consumption', () => {
    const firstQuery = { ...productionQuery, settlement: { ...productionSettlement, population: 2_000_000 } };
    const doubledQuery = { ...firstQuery, settlement: { ...firstQuery.settlement, population: 4_000_000 } };
    const first = getSettlementProduction(firstQuery);
    const doubled = getSettlementProduction(doubledQuery);
    if (first.status !== 'ready' || doubled.status !== 'ready') throw new Error('Expected production');
    expect(first.tier).toBe('highly_developed');
    expect(doubled.tier).toBe(first.tier);
    expect(doubled.annualProduction.food).toBe(first.annualProduction.food * 2);
    const firstNeeds = getSettlementConsumption({ settlement: firstQuery.settlement, economyTuning });
    const doubledNeeds = getSettlementConsumption({ settlement: doubledQuery.settlement, economyTuning });
    if (firstNeeds.status !== 'ready' || doubledNeeds.status !== 'ready') throw new Error('Expected consumption');
    for (const resource of ['food', 'minerals', 'components'] as const) {
      expect(doubledNeeds.annualConsumption[resource]).toBe(firstNeeds.annualConsumption[resource] * 2);
    }
  });

  it('no City assignment means zero Components production despite every resident needing them', () => {
    for (const primaryFocus of ['agriculture', 'mining'] as const) {
      const settlement = { ...productionSettlement, primaryFocus };
      expect(getSettlementProduction({ ...productionQuery, settlement }))
        .toMatchObject({ annualProduction: { components: 0 } });
      expect(getSettlementConsumption({ settlement, economyTuning }))
        .toMatchObject({ annualConsumption: { components: 100_000 } });
    }
  });

  it('D10 zero Fertility produces zero Agriculture without changing focus or another role', () => {
    const characteristics = { ...productionTraits, fertilityStars: 0 };
    expect(getSettlementProduction({ ...productionQuery, characteristics }))
      .toMatchObject({ status: 'ready', annualProduction: { food: 0, minerals: 0, components: 0 } });
    expect(getSettlementProduction({ ...productionQuery, characteristics,
      settlement: { ...productionSettlement, primaryFocus: 'city' } })).toMatchObject({ status: 'ready' });
    expect(getSettlementProduction({ ...productionQuery,
      characteristics: { ...characteristics, fertilityStars: 1 } }))
      .toMatchObject({ status: 'ready', annualProduction: { food: 480_000, minerals: 0, components: 0 } });
  });

  it('zero Habitability uses the approved fixed capacity and normal tier thresholds', () => {
    expect(getSettlementProduction({ ...productionQuery,
      characteristics: { ...productionTraits, habitabilityStars: 0 } }))
      .toMatchObject({ status: 'ready', tier: 'highly_developed' });
  });

  it('full engineered cloud production gates development rather than inferring an ordinary tier', () => {
    expect(getSettlementProduction({ ...productionQuery, settlement: cloudRecord, characteristics: cloudTraits,
      regionSize: productionRegionSize(1, 'venus') }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
  });

  it('underwater uses ordinary matching traits with zero effective Minerals', () => {
    const regionSize = productionRegionSize(1, 'venus');
    expect(getSettlementProduction({ ...productionQuery, settlement: underwaterRecord, characteristics: underwaterTraits,
      regionSize: { ...regionSize, read: { ...regionSize.read, groupId: 'venus-underwater' } } }))
      .toMatchObject({ status: 'ready', annualProduction: { food: 1_200_000, minerals: 0, components: 0 } });
  });

  it.each([terminatorRecord, outpostRecord])('excludes special $kind identities from ordinary production', settlement => {
    expect(getSettlementProduction({ ...productionQuery, settlement })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each(['economyTuning', 'populationTuning'] as const)('omitted/null %s gates, supplied undefined rejects', key => {
    const omitted = { ...productionQuery };
    delete omitted[key];
    const reason = key === 'economyTuning' ? 'economy_tuning' : 'population_tuning';
    expect(getSettlementProduction(omitted)).toEqual({ status: 'approval_required', reason });
    expect(getSettlementProduction({ ...productionQuery, [key]: null })).toEqual({ status: 'approval_required', reason });
    expect(getSettlementProduction({ ...productionQuery, [key]: undefined })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('uses caller supplied authored tuning, not imported test rates or automatic City adjustment', () => {
    const tuning = { ...economyTuning, productionPerResidentYear: { food: 2.5, minerals: 7, components: 0.125 },
      tierModifiers: { ...economyTuning.tierModifiers, developed: 0.25 } };
    expect(getSettlementProduction({ ...productionQuery, economyTuning: tuning }))
      .toMatchObject({ annualProduction: { food: 625_000, minerals: 0, components: 0 } });
  });

  it('is repeatable without mutating or freezing caller data', () => {
    const input = structuredClone(productionQuery);
    const before = structuredClone(input);
    const first = getSettlementProduction(input);
    expect(Object.isFrozen(input)).toBe(false);
    expect(Object.isFrozen(input.settlement)).toBe(false);
    expect(input).toEqual(before);
    expect(getSettlementProduction(freezeData(input))).toEqual(first);
  });

  it('rejects tier-capacity overflow and finite-input production overflow', () => {
    expect(getSettlementProduction({ ...productionQuery,
      populationTuning: { ...populationTuning, softCapacityPerHabitabilityStar: Number.MAX_VALUE } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(getSettlementProduction({ ...productionQuery, economyTuning: { ...economyTuning,
      productionPerResidentYear: { food: Number.MAX_VALUE, minerals: 3, components: 0.3 } } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});