import { describe, expect, it } from 'vitest';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { venusColonization } from '../../testing/colonization-test-data';
import type { ColonizationRegionDefinition } from '../../models/colonization.model';
import type { TerraformingData } from '../../models/terraforming.model';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';
import { prepareDescentCarry } from './colonization-prepared-descent-carry';
import { descentCandidate, descentCarryQuery, claimedDescent } from './colonization-prepared-descent-test-fixtures';
import { resolveRegionCharacteristics } from './colonization-characteristics';
import { getRoleProduction } from './colonization-role-production';
import { roleQuery } from './colonization-production-consumption-test-fixtures';

describe('prepared civic carry with UNFUNDED, approval-required landing', () => {
  it.each(['agriculture', 'city'] as const)('retains exact source identity/population/foundation/history/capital/%s role', primaryFocus => {
    const candidate = descentCandidate();
    const cloud = { ...candidate.currentCloudRecord, primaryFocus, population: 1_234_567 };
    const query = descentCarryQuery({ ...candidate, currentCloudRecord: cloud, settlements: [cloud] });
    const source = query.candidateQuery.currentCloudRecord;
    const result = prepareDescentCarry(query);
    if (result.status !== 'proposed') throw new Error('Expected carry');
    expect(result.proposal).toEqual({ destination: query.candidateQuery.destination, descendedYear: 2301,
      landingPolicy: 'approval_required', funding: 'unfunded', preservedCivic: {
        id: source.id, name: source.name, population: source.population, planetId: source.planetId,
        foundedYear: source.foundedYear, primaryFocus, originSiteId: source.siteId,
        historicalFacts: query.historicalFacts, historicalCapitalSettlementId: source.id } });
    expect(isOrdinarySettlementRecord(result.proposal)).toBe(false);
    for (const key of ['tier', 'secondaryFocus', 'developmentStage', 'achievements', 'kind']) {
      expect(result.proposal).not.toHaveProperty(key);
      expect(result.proposal.preservedCivic).not.toHaveProperty(key);
    }
    expect(result.proposal.preservedCivic.foundedYear).toBe(2107);
    expect(result.proposal.preservedCivic.foundedYear).not.toBe(result.proposal.descendedYear);
  });

  it('copies/deep-freezes every output, never inputs or original capital history', () => {
    const query = descentCarryQuery(descentCandidate(true, 'c'));
    const withHistory = { ...query, historicalCapitalSettlementId: 'pioneer', historicalFacts: {
      ...query.historicalFacts, firstMillion: { settlementId: query.candidateQuery.currentCloudRecord.id, year: 2250 },
      firstSurfaceDescent: { settlementId: 'pioneer', year: 2200 } } };
    const before = structuredClone(withHistory);
    const result = prepareDescentCarry(withHistory);
    if (result.status !== 'proposed') throw new Error('Expected carry');
    expect(result.proposal.preservedCivic.historicalCapitalSettlementId).toBe('pioneer');
    expect(result.proposal.destination).not.toBe(withHistory.candidateQuery.destination);
    expect(result.proposal.preservedCivic.historicalFacts).not.toBe(withHistory.historicalFacts);
    expect(result.proposal.preservedCivic.historicalFacts.firstMillion).not.toBe(withHistory.historicalFacts.firstMillion);
    for (const value of [result, result.proposal, result.proposal.preservedCivic, result.proposal.destination,
      result.proposal.preservedCivic.historicalFacts, result.proposal.preservedCivic.historicalFacts.centennials,
      result.proposal.preservedCivic.historicalFacts.firstMillion, result.proposal.preservedCivic.historicalFacts.formerCapitalSettlementIds]) {
      expect(Object.isFrozen(value)).toBe(true);
    }
    for (const value of [withHistory, withHistory.historicalFacts, withHistory.historicalFacts.firstMillion,
      withHistory.candidateQuery.currentCloudRecord, withHistory.candidateQuery.destination]) expect(Object.isFrozen(value)).toBe(false);
    expect(withHistory).toEqual(before);
  });

  it('rechecks candidate rather than accepting caller eligible flags, even for existing own claim', () => {
    expect(prepareDescentCarry(descentCarryQuery(claimedDescent(descentCandidate(true, 'e')))))
      .toEqual({ status: 'blocked', reason: 'unreachable' });
    const query = descentCarryQuery();
    expect(prepareDescentCarry({ ...query, candidateQuery: { ...query.candidateQuery, eligible: true } }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(prepareDescentCarry({ ...query, candidateQuery: { ...query.candidateQuery, ordinaryEnvironmentPermission: null } }))
      .toEqual({ status: 'approval_required', reason: 'environment_permission' });
    expect(prepareDescentCarry({ ...query, historicalCapitalSettlementId: null })).toMatchObject({ status: 'proposed',
      proposal: { preservedCivic: { historicalCapitalSettlementId: null } } });
  });

  it('poor regional match underperforms through existing role kernel, never automatic respec', () => {
    const candidate = descentCandidate();
    const cloud = { ...candidate.currentCloudRecord, primaryFocus: 'agriculture' as const };
    const result = prepareDescentCarry(descentCarryQuery({ ...candidate, currentCloudRecord: cloud, settlements: [cloud] }));
    if (result.status !== 'proposed') throw new Error('Expected carry');
    const poor = getRoleProduction({ ...roleQuery, focus: result.proposal.preservedCivic.primaryFocus,
      assignedPopulation: result.proposal.preservedCivic.population, matchingStars: 1 });
    const good = getRoleProduction({ ...roleQuery, focus: result.proposal.preservedCivic.primaryFocus,
      assignedPopulation: result.proposal.preservedCivic.population, matchingStars: 5 });
    if (poor.status !== 'ready' || good.status !== 'ready') throw new Error('Expected existing role arithmetic');
    expect(poor.annualProduction).toBeLessThan(good.annualProduction);
    expect(result.proposal.preservedCivic.primaryFocus).toBe('agriculture');
  });

  it('underwater minerals remain zero through actual authored characteristics and existing production, no separate economy', () => {
    const region = venusColonization.regions.find(item => item.id === 'venus_aphrodite_basin');
    if (!region) throw new Error('Missing authored region');
    const terraforming = terraformingJson as unknown as TerraformingData;
    const phase = terraforming.planets.venus.phases.find(item => item.id === 'venus_phase_4_water') ?? null;
    const characteristics = resolveRegionCharacteristics(region as unknown as ColonizationRegionDefinition,
      { phase, phaseId: 'venus_phase_4_water', activeVariant: 'wild_venus', activeChoiceIds: [], isProjected: false });
    if (characteristics.status !== 'available') throw new Error('Expected authored projection');
    expect(characteristics.characteristics).toMatchObject({ effectiveMineralsStars: 0, miningForbidden: true });
    expect(getRoleProduction({ ...roleQuery, focus: 'mining', matchingStars: characteristics.characteristics.effectiveMineralsStars }))
      .toEqual({ status: 'ready', resource: 'minerals', annualProduction: 0 });
    const candidate = descentCandidate();
    expect(prepareDescentCarry(descentCarryQuery({ ...candidate, destination: { ...candidate.destination, environment: 'underwater' },
      ordinaryEnvironmentPermission: { ...candidate.destination, environment: 'underwater', eligibility: { eligible: true } } })))
      .toMatchObject({ status: 'proposed', proposal: { destination: { environment: 'underwater' }, landingPolicy: 'approval_required' } });
  });

  it('JSON round-trip preserves exact prepared carry, not active saves or compatibility', () => {
    const query = descentCarryQuery(claimedDescent());
    const result = prepareDescentCarry(query);
    expect(prepareDescentCarry(JSON.parse(JSON.stringify(query)))).toEqual(result);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });
});