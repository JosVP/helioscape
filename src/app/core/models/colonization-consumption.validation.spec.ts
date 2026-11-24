import { describe, expect, it } from 'vitest';
import { isOutpostConsumptionQuery, isOutpostImportRates, isPopulationConsumptionQuery,
  isSettlementConsumptionQuery } from './colonization-consumption.validation';
import { getOutpostConsumption, getPopulationConsumption, getSettlementConsumption } from
  '../systems/colonization/colonization-consumption';
import { cloudRecord, economyTuning, hostileData, outpostRecord, productionSettlement,
  terminatorRecord } from '../systems/colonization/colonization-production-consumption-test-fixtures';

describe('strict consumption query guards', () => {
  const query = { population: 1, economyTuning };
  const outpostQuery = { outpost: outpostRecord, importRates: { food: 0.125, components: 0.25 } };

  it('accepts plain and null-prototype data with missing/null approval dependencies', () => {
    expect(isPopulationConsumptionQuery(query)).toBe(true);
    expect(isPopulationConsumptionQuery(Object.assign(Object.create(null), query))).toBe(true);
    expect(isPopulationConsumptionQuery({ population: 0 })).toBe(true);
    expect(isPopulationConsumptionQuery({ population: 0, economyTuning: null })).toBe(true);
    expect(isOutpostConsumptionQuery(outpostQuery)).toBe(true);
    expect(isOutpostConsumptionQuery({ outpost: outpostRecord, importRates: null })).toBe(true);
    expect(isSettlementConsumptionQuery({ settlement: cloudRecord })).toBe(true);
  });

  it.each([null, [], new Date(), Object.create(query), { ...query, extra: 1 },
    { ...query, [Symbol('extra')]: 0 }, hostileData(query, 'population'),
    hostileData(query, 'economyTuning', false)])('rejects non-data and unexpected properties safely', value => {
    expect(isPopulationConsumptionQuery(value)).toBe(false);
  });

  it.each([-1, 0.5, Number.MAX_SAFE_INTEGER + 1, Infinity, NaN, undefined])
  ('rejects invalid actual residents %s', population => {
    expect(isPopulationConsumptionQuery({ ...query, population })).toBe(false);
    expect(isSettlementConsumptionQuery({ settlement: { ...productionSettlement, population } })).toBe(false);
    expect(isOutpostConsumptionQuery({ ...outpostQuery, outpost: { ...outpostRecord, population } })).toBe(false);
  });

  it('validates entire supplied tuning even with zero residents or missing other dependencies', () => {
    for (const tuning of [undefined, {}, { ...economyTuning, starModifiers: {} },
      { ...economyTuning, consumptionPerResidentYear: hostileData(economyTuning.consumptionPerResidentYear, 'food') }]) {
      expect(getPopulationConsumption({ population: 0, economyTuning: tuning }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(getSettlementConsumption({ settlement: cloudRecord, economyTuning: tuning }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('does not accept special projects or getter-bearing records in ordinary consumption', () => {
    for (const settlement of [outpostRecord, terminatorRecord, hostileData(productionSettlement, 'population')]) {
      expect(isSettlementConsumptionQuery({ settlement })).toBe(false);
    }
  });

  it('requires explicit nonnegative Food/Components only, rejecting nested accessors/hidden fields', () => {
    expect(isOutpostImportRates({ food: 0, components: Number.MAX_VALUE })).toBe(true);
    for (const importRates of [undefined, { food: 1, components: 1, minerals: 0 },
      { food: -1, components: 0 }, { food: 0, components: Infinity },
      hostileData(outpostQuery.importRates, 'food'), hostileData(outpostQuery.importRates, 'components', false)]) {
      expect(getOutpostConsumption({ outpost: { ...outpostRecord, population: 0 }, importRates }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(isOutpostConsumptionQuery({ ...outpostQuery, outpost: hostileData(outpostRecord, 'siteId') })).toBe(false);
    expect(isOutpostConsumptionQuery({ ...outpostQuery, outpost: { population: 7 } })).toBe(false);
  });
});