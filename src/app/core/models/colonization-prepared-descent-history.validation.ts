import type { ColonizationHistoricalFacts, SettlementHistoryFact } from './colonization-history.model';
import type { PreparedDescentCarryQuery } from './colonization-prepared-descent.model';
import { hasContractKeys, isContractId, isContractObject, isFiniteQuantity } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isPreparedDescentCandidateQuery } from './colonization-prepared-descent.validation';

function isHistoryFact(value: unknown): value is SettlementHistoryFact {
  return isContractObject(value) && hasContractKeys(value, ['settlementId', 'year'])
    && isContractId(value['settlementId']) && isFiniteQuantity(value['year']);
}

/** Exact supplied civic facts only. No current-save migration or compatibility adapter. */
export function isPreparedDescentHistoricalFacts(value: unknown): value is ColonizationHistoricalFacts {
  if (!isContractObject(value) || !hasContractKeys(value, ['firstMillion', 'centennials',
    'firstSurfaceDescent', 'formerCapitalSettlementIds', 'capitalOvertaking'])
    || value['firstMillion'] !== null && !isHistoryFact(value['firstMillion'])
    || value['firstSurfaceDescent'] !== null && !isHistoryFact(value['firstSurfaceDescent'])
    || !isEconomyDataArray(value['formerCapitalSettlementIds'])
    || !value['formerCapitalSettlementIds'].every(isContractId)) return false;
  const centennials = value['centennials'];
  if (!isContractObject(centennials) || !hasContractKeys(centennials, Object.keys(centennials))
    || !Object.entries(centennials).every(([id, year]) => isContractId(id)
      && !['__proto__', 'constructor', 'prototype'].includes(id) && isFiniteQuantity(year))) return false;
  const overtaking = value['capitalOvertaking'];
  return overtaking === null || isContractObject(overtaking)
    && hasContractKeys(overtaking, ['capitalSettlementId', 'overtakingSettlementId', 'year'])
    && isContractId(overtaking['capitalSettlementId']) && isContractId(overtaking['overtakingSettlementId'])
    && isFiniteQuantity(overtaking['year'])
    && overtaking['capitalSettlementId'] !== overtaking['overtakingSettlementId'];
}

/** References must resolve actual current local-world records, not new-world inventions.
 * Achievement thresholds are not recomputed from today's population or invented tuning.
 */
export function isPreparedDescentCarryQuery(value: unknown): value is PreparedDescentCarryQuery {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['candidateQuery', 'historicalFacts', 'historicalCapitalSettlementId'])
    || !isPreparedDescentCandidateQuery(value['candidateQuery'])
    || !isPreparedDescentHistoricalFacts(value['historicalFacts'])
    || value['historicalCapitalSettlementId'] !== null
      && !isContractId(value['historicalCapitalSettlementId'])) return false;
  const query = value as unknown as PreparedDescentCarryQuery;
  const records = query.candidateQuery.settlements;
  const year = query.candidateQuery.queryYear;
  const referencesYear = (id: string, date: number): boolean => {
    const record = records.find(item => item.id === id);
    return record !== undefined && date >= record.foundedYear && date <= year;
  };
  const facts = query.historicalFacts;
  if (facts.firstMillion !== null && !referencesYear(facts.firstMillion.settlementId, facts.firstMillion.year)) return false;
  if (facts.firstSurfaceDescent !== null && (!referencesYear(facts.firstSurfaceDescent.settlementId,
    facts.firstSurfaceDescent.year) || !records.some(record => record.id === facts.firstSurfaceDescent?.settlementId
      && record.kind === 'ordinary'))) return false;
  if (!Object.entries(facts.centennials).every(([id, date]) => referencesYear(id, date))) return false;
  const former = facts.formerCapitalSettlementIds;
  if (new Set(former).size !== former.length || !former.every(id => records.some(record => record.id === id))) return false;
  const capital = query.historicalCapitalSettlementId;
  if (capital !== null && (!records.some(record => record.id === capital) || former.includes(capital))) return false;
  const overtaking = facts.capitalOvertaking;
  return overtaking === null || referencesYear(overtaking.capitalSettlementId, overtaking.year)
    && referencesYear(overtaking.overtakingSettlementId, overtaking.year);
}