import { describe, expect, it, vi } from 'vitest';
import { isPreparedDescentCarryQuery, isPreparedDescentHistoricalFacts } from './colonization-prepared-descent-history.validation';
import { prepareDescentCarry } from '../systems/colonization/colonization-prepared-descent-carry';
import { descentCandidate, descentCarryQuery } from '../systems/colonization/colonization-prepared-descent-test-fixtures';

describe('strict supplied descent civic history, not migration/save guards', () => {
  it('accepts exact coherent history references and original/current historical capital identity', () => {
    const query = descentCarryQuery(descentCandidate(true, 'c'));
    const cloudId = query.candidateQuery.currentCloudRecord.id;
    const historicalFacts = { ...query.historicalFacts, firstMillion: { settlementId: cloudId, year: 2250 },
      firstSurfaceDescent: { settlementId: 'pioneer', year: 2200 },
      formerCapitalSettlementIds: ['pioneer'], capitalOvertaking: {
        capitalSettlementId: 'pioneer', overtakingSettlementId: cloudId, year: 2251 } };
    expect(isPreparedDescentCarryQuery({ ...query, historicalFacts })).toBe(true);
    expect(isPreparedDescentCarryQuery({ ...query, historicalCapitalSettlementId: null })).toBe(true);
  });

  it('rejects future and pre-founding dates in every dated history field BEFORE missing gates', () => {
    const query = descentCarryQuery(descentCandidate(true, 'c'));
    const id = query.candidateQuery.currentCloudRecord.id;
    for (const year of [2000, 2301, -1, NaN, Infinity]) {
      const histories = [
        { ...query.historicalFacts, firstMillion: { settlementId: id, year } },
        { ...query.historicalFacts, centennials: { [id]: year } },
        { ...query.historicalFacts, firstSurfaceDescent: { settlementId: 'pioneer', year } },
        { ...query.historicalFacts, capitalOvertaking: { capitalSettlementId: id, overtakingSettlementId: 'pioneer', year } },
      ];
      for (const historicalFacts of histories) {
        expect(prepareDescentCarry({ ...query, candidateQuery: { ...query.candidateQuery, ordinaryReach: null,
          ordinaryEnvironmentPermission: null }, historicalFacts })).toEqual({ status: 'rejected', reason: 'invalid_input' });
      }
    }
  });

  it('rejects missing-world IDs, duplicate former capitals and contradictory capital facts', () => {
    const query = descentCarryQuery(descentCandidate(true, 'c'));
    const id = query.candidateQuery.currentCloudRecord.id;
    const histories = [
      { ...query.historicalFacts, firstMillion: { settlementId: 'foreign', year: 2250 } },
      { ...query.historicalFacts, centennials: { foreign: 2250 } },
      { ...query.historicalFacts, firstSurfaceDescent: { settlementId: 'foreign', year: 2250 } },
      { ...query.historicalFacts, firstSurfaceDescent: { settlementId: id, year: 2250 } },
      { ...query.historicalFacts, formerCapitalSettlementIds: ['foreign'] },
      { ...query.historicalFacts, formerCapitalSettlementIds: ['pioneer', 'pioneer'] },
      { ...query.historicalFacts, formerCapitalSettlementIds: [id] },
      { ...query.historicalFacts, capitalOvertaking: { capitalSettlementId: id, overtakingSettlementId: id, year: 2250 } },
      { ...query.historicalFacts, capitalOvertaking: { capitalSettlementId: id, overtakingSettlementId: 'foreign', year: 2250 } },
    ];
    for (const historicalFacts of histories) expect(isPreparedDescentCarryQuery({ ...query, historicalFacts })).toBe(false);
    expect(isPreparedDescentCarryQuery({ ...query, historicalCapitalSettlementId: 'foreign' })).toBe(false);
  });

  it('does not infer history from new world or manufacture schema defaults', () => {
    const query = descentCarryQuery();
    const missing = { ...query.historicalFacts };
    Reflect.deleteProperty(missing, 'firstMillion');
    for (const historicalFacts of [null, {}, missing, { ...query.historicalFacts, achievement: true },
      { ...query.historicalFacts, formerCapitalSettlementIds: Array(1) },
      { ...query.historicalFacts, firstMillion: { settlementId: '', year: 2200 } }]) {
      expect(isPreparedDescentHistoricalFacts(historicalFacts)).toBe(false);
      expect(isPreparedDescentCarryQuery({ ...query, historicalFacts })).toBe(false);
    }
    expect(isPreparedDescentCarryQuery({ ...query, eligible: true })).toBe(false);
  });

  it('rejects accessor/hidden/inherited/symbol data and sparse arrays without reading them', () => {
    const query = descentCarryQuery();
    const getter = vi.fn(() => 2207);
    const centennials = Object.defineProperty({}, query.candidateQuery.currentCloudRecord.id, { enumerable: true, get: getter });
    const accessorFact = Object.defineProperty({ settlementId: 'pioneer' }, 'year', { enumerable: true, get: getter });
    const bad = [
      { ...query.historicalFacts, centennials }, { ...query.historicalFacts, firstMillion: accessorFact },
      { ...query.historicalFacts, centennials: Object.create({ inherited: 2200 }) },
      { ...query.historicalFacts, centennials: { [Symbol('history')]: 2207 } },
      { ...query.historicalFacts, centennials: { constructor: 2207 } },
      Object.defineProperty({ ...query.historicalFacts }, 'firstMillion', { enumerable: false, value: null }),
      { ...query.historicalFacts, formerCapitalSettlementIds: Object.assign([], { extra: 'id' }) },
    ];
    for (const historicalFacts of bad) expect(isPreparedDescentCarryQuery({ ...query, historicalFacts })).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });
});