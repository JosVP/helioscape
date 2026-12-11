import { describe, expect, it } from 'vitest';
import { isRegionCharacteristicSnapshot, isRoleProductionQuery, isSecondaryPotentialCapQuery,
  isSecondaryRegionalPotential, isSecondaryRoleProductionQuery,
  isSettlementProductionQuery } from './colonization-production.validation';
import { getSettlementProduction } from '../systems/colonization/colonization-production';
import { activatedRecord, cloudRecord, cloudTraits, hostileData, productionQuery, productionRegionSize, productionTraits,
  roleQuery, secondaryRecord, underwaterRecord, underwaterTraits } from
  '../systems/colonization/colonization-production-consumption-test-fixtures';

describe('strict production query guards', () => {
  it('accepts complete plain/null-prototype data and optional omitted/null dependencies', () => {
    expect(isSettlementProductionQuery(productionQuery)).toBe(true);
    expect(isSettlementProductionQuery(Object.assign(Object.create(null), productionQuery))).toBe(true);
    expect(isSettlementProductionQuery({ settlement: productionQuery.settlement,
      characteristics: productionTraits, regionSize: productionRegionSize(),
      economyTuning: null, populationTuning: null })).toBe(true);
    expect(isRoleProductionQuery(roleQuery)).toBe(true);
    expect(isSecondaryRoleProductionQuery(roleQuery)).toBe(true);
  });

  it.each([null, [], new Date(), Object.create(productionQuery),
    { ...productionQuery, extra: 1 }, { ...productionQuery, [Symbol('extra')]: 1 },
    hostileData(productionQuery, 'settlement'), hostileData(productionQuery, 'economyTuning', false)])
  ('rejects non-plain/non-enumerable/accessor/unknown-key data without executing getters', value => {
    expect(isSettlementProductionQuery(value)).toBe(false);
  });

  it.each(['fertilityStars', 'habitabilityStars', 'authoredMineralsStars', 'effectiveMineralsStars'])
  ('rejects malformed or accessor %s', key => {
    for (const value of [-1, 0.5, 6, Infinity, NaN, undefined]) {
      expect(isRegionCharacteristicSnapshot({ ...productionTraits, [key]: value })).toBe(false);
    }
    expect(isRegionCharacteristicSnapshot(hostileData(productionTraits, key))).toBe(false);
  });

  it('validates snapshot semantics and settlement/environment coherence', () => {
    expect(isRegionCharacteristicSnapshot(underwaterTraits)).toBe(true);
    expect(isRegionCharacteristicSnapshot(cloudTraits)).toBe(true);
    for (const traits of [{ ...productionTraits, effectiveMineralsStars: 0 },
      { ...productionTraits, miningForbidden: true }, { ...underwaterTraits, effectiveMineralsStars: 1 },
      { ...underwaterTraits, miningForbidden: false }, { ...cloudTraits, fertilityStars: 2 },
      { ...cloudTraits, habitabilityStars: 4 }, { ...cloudTraits, authoredMineralsStars: 1 }]) {
      expect(isRegionCharacteristicSnapshot(traits)).toBe(false);
    }
    for (const [settlement, characteristics] of [[cloudRecord, productionTraits],
      [underwaterRecord, productionTraits], [productionQuery.settlement, underwaterTraits]]) {
      expect(isSettlementProductionQuery({ ...productionQuery, settlement, characteristics })).toBe(false);
    }
  });

  it('rejects malformed supplied configuration before zero-star/cloud/size gates', () => {
    for (const settlement of [cloudRecord, activatedRecord, secondaryRecord, productionQuery.settlement]) {
      const characteristics = settlement.kind === 'cloud' ? cloudTraits : productionTraits;
      for (const key of ['economyTuning', 'populationTuning', 'regionSize']) {
        for (const malformed of [undefined, {}, hostileData(roleQuery, 'focus')]) {
          expect(getSettlementProduction({ ...productionQuery, settlement, characteristics, [key]: malformed }))
            .toEqual({ status: 'rejected', reason: 'invalid_input' });
        }
      }
    }
    expect(getSettlementProduction({ ...productionQuery, economyTuning: {},
      characteristics: { ...productionTraits, fertilityStars: 0, habitabilityStars: 0 } }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects nested getters and malformed residents/allocation instead of reading or repairing', () => {
    expect(isSettlementProductionQuery({ ...productionQuery,
      settlement: hostileData(productionQuery.settlement, 'population') })).toBe(false);
    for (const population of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, Infinity, NaN]) {
      expect(isSettlementProductionQuery({ ...productionQuery,
        settlement: { ...productionQuery.settlement, population } })).toBe(false);
    }
    expect(isSettlementProductionQuery({ ...productionQuery, settlement: { ...secondaryRecord,
      secondaryFocus: { ...secondaryRecord.secondaryFocus, assignedPopulation: 1 } } })).toBe(false);
  });

  it('potential validates dimensions, focus identity and no legacy alias', () => {
    expect(isSecondaryRegionalPotential({ focus: 'mining', fullRoleProductionPerYear: 0.125 })).toBe(true);
    for (const potential of [{ focus: 'mining', fullRoleProductionPerYear: -1 },
      { focus: 'mining', fullRoleProductionPerYear: Infinity },
      { focus: 'mining', fullRoleProductionPerYear: 1, population: 10 }]) {
      expect(isSecondaryRegionalPotential(potential)).toBe(false);
    }
    expect(isSecondaryRoleProductionQuery({ ...roleQuery,
      secondaryRegionalPotential: { focus: 'city', fullRoleProductionPerYear: 1 } })).toBe(false);
    expect(isSecondaryRoleProductionQuery({ ...roleQuery, secondaryPotential: null })).toBe(false);
    expect(isSecondaryPotentialCapQuery({ rawAssignedRoleOutput: 0.1, fullRegionalPotential: 0.2 })).toBe(true);
    expect(isSecondaryPotentialCapQuery({ rawAssignedRoleOutput: 1, fullRegionalPotential: 2, extra: 0 })).toBe(false);
  });

  it('requires a size envelope with matching ordinary identity, never a bare multiplier', () => {
    const { regionSize, ...withoutSize } = productionQuery;
    expect(isSettlementProductionQuery(withoutSize)).toBe(false);
    for (const size of [null, undefined, 1, { multiplier: 1 }, regionSize.read,
      productionRegionSize(1, 'venus'), productionRegionSize(1, 'mars', 'foreign'),
      hostileData(regionSize, 'read'), { ...regionSize, purpose: 'real-map-unavailable' }]) {
      expect(isSettlementProductionQuery({ ...productionQuery, regionSize: size })).toBe(false);
    }
    expect(isSettlementProductionQuery({ ...productionQuery, settlement: cloudRecord,
      characteristics: cloudTraits, regionSize: productionRegionSize(1, 'venus') })).toBe(true);
  });

  it('underwater remains single-focus and cannot mine', () => {
    const query = { ...productionQuery, settlement: underwaterRecord, characteristics: underwaterTraits,
      regionSize: productionRegionSize(1, 'venus') };
    expect(isSettlementProductionQuery(query)).toBe(true);
    expect(isSettlementProductionQuery({ ...query, settlement: { ...underwaterRecord, primaryFocus: 'mining' } })).toBe(false);
    expect(isSettlementProductionQuery({ ...query, settlement: { ...underwaterRecord,
      population: secondaryRecord.population, secondaryFocus: { ...secondaryRecord.secondaryFocus, focus: 'city' } } })).toBe(false);
  });
});