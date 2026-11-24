import { describe, expect, it } from 'vitest';
import type { PreparedCloudCompletionBook,
  PreparedCloudComponentArrival } from '../../models/colonization-prepared-cloud-build.model';
import { applyCloudComponentArrival } from './colonization-prepared-cloud-arrival';
import { reservePreparedCloudSite } from './colonization-prepared-cloud-site';
import { prepareDescentCarry } from './colonization-prepared-descent-carry';
import { getDescentCandidateEligibility } from './colonization-prepared-descent-candidate';
import { descentCandidate, descentCarryQuery } from './colonization-prepared-descent-test-fixtures';
import { preparedCloudArrival, preparedCloudArrivalQuery, preparedCloudProject,
  preparedCloudSiteQuery } from './colonization-prepared-cloud-test-fixtures';

// Non-monotonic supplied facts: component 0 arrives last, independently of processing order.
const arrivalYears = [2139, 2112, 2124] as const;
function arrival(index: 0 | 1 | 2): PreparedCloudComponentArrival {
  return { ...preparedCloudArrival(index), arrivalYear: arrivalYears[index] };
}

describe('prepared cloud mixed checkpoint and civic-carry stress', () => {
  it.each([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] as const)(
    'keeps latest required arrival and one proposal through duplicate/carry/replay order %j', (...order) => {
      let state = preparedCloudArrivalQuery().state;
      let proposals = 0;
      for (const [position, index] of order.entries()) {
        const fact = arrival(index);
        const query = { ...preparedCloudArrivalQuery(state, fact), observedYear: 2139,
          requiredComponentIds: [...preparedCloudProject().requiredComponentIds].reverse() };
        const before = structuredClone(query);
        const result = applyCloudComponentArrival(query);
        if (result.status !== 'proposed') throw new Error('Expected arrival proposal');
        expect(query).toEqual(before);
        expect(result.completionProposal !== null).toBe(position === 2);
        state = result.state;
        if (result.completionProposal) {
          proposals++;
          expect(result.completionProposal.foundedYear).toBe(2139);
          const base = descentCandidate();
          const source = structuredClone(result.completionProposal);
          const candidate = { ...base, currentCloudRecord: source, settlements: [source] };
          const carry = prepareDescentCarry(descentCarryQuery(candidate));
          if (carry.status !== 'proposed') throw new Error('Expected prepared civic carry');
          expect(carry.proposal.preservedCivic).toMatchObject({ id: source.id, foundedYear: 2139,
            primaryFocus: source.primaryFocus, population: source.population, originSiteId: source.siteId });
          expect(carry.proposal.landingPolicy).toBe('approval_required');
          // Source removal is not a fabricated landed record or approved runtime descent.
          expect(getDescentCandidateEligibility({ ...candidate, settlements: [], ordinaryReach: null }))
            .toEqual({ status: 'rejected', reason: 'invalid_input' });
        }
        const copyFact = { ...fact, deliveryId: `checkpoint-copy-${index}` };
        const copy = applyCloudComponentArrival(preparedCloudArrivalQuery(state, copyFact));
        if (copy.status !== 'proposed') throw new Error('Expected copied arrival fact');
        expect(copy.completionProposal).toBeNull();
        expect(copy.changed).toBe(true);
        state = JSON.parse(JSON.stringify(copy.state)) as PreparedCloudCompletionBook;
        state = { ...state, arrivals: [...state.arrivals].reverse() };
      }
      expect(proposals).toBe(1);
      expect(state.projects).toEqual([]);
      expect(state.completions).toEqual([{ project: preparedCloudProject(), completedYear: 2139 }]);
      for (const index of [2, 0, 1] as const) {
        const replay = applyCloudComponentArrival(preparedCloudArrivalQuery(state, arrival(index)));
        if (replay.status !== 'proposed') throw new Error('Expected durable retired replay');
        expect(replay).toMatchObject({ changed: false, completionProposal: null, state });
        expect(replay.state.completions[0]?.project).not.toBe(state.completions[0]?.project);
        expect(Object.isFrozen(replay.state.completions[0]?.project.target)).toBe(true);
      }
    });

  it('isolates same-focus sites with different arrival maxima and duplicate interleaving', () => {
    const first = preparedCloudProject();
    const site = preparedCloudSiteQuery().cloudSites?.[1];
    if (!site) throw new Error('Missing second prepared site');
    const second = { ...first, target: { ...first.target, projectId: 'stress-second',
      settlementId: 'stress-city', name: 'Stress Cloud', siteId: site.id } };
    let state: PreparedCloudCompletionBook = { projects: [first, second], arrivals: [], completions: [] };
    const proposalYears: Record<string, number> = {};
    for (const [project, index] of [[first, 0], [second, 2], [first, 2], [second, 0],
      [second, 1], [first, 1]] as const) {
      const fact = { ...arrival(index), projectId: project.target.projectId,
        deliveryId: `${project.target.projectId}-${index}`,
        arrivalYear: arrivalYears[index] + (project === second ? 23 : 0) };
      const result = applyCloudComponentArrival(preparedCloudArrivalQuery(state, fact));
      if (result.status !== 'proposed') throw new Error('Expected independent arrival');
      if (result.completionProposal) proposalYears[result.completionProposal.id] = result.completionProposal.foundedYear;
      const duplicate = applyCloudComponentArrival(preparedCloudArrivalQuery(result.state, fact));
      if (duplicate.status !== 'proposed') throw new Error('Expected exact duplicate');
      expect(duplicate).toMatchObject({ changed: false, completionProposal: null });
      state = duplicate.state;
    }
    expect(proposalYears).toEqual({ [first.target.settlementId]: 2139, [second.target.settlementId]: 2162 });
    expect(state.projects).toEqual([]);
    expect(state.completions.map(fact => fact.completedYear)).toEqual([2162, 2139]);
  });

  it('rejects cloned same-site different-project ownership and full target metadata substitutions', () => {
    const base = preparedCloudSiteQuery();
    const reserved = reservePreparedCloudSite(base);
    if (reserved.status !== 'proposed') throw new Error('Expected site claim');
    const query = { ...base, pendingCloudProjects: structuredClone(reserved.pendingCloudProjects) };
    expect(reservePreparedCloudSite({ ...query, target: { ...base.target, projectId: 'competitor',
      settlementId: 'competitor-city', name: 'Competitor Cloud' } })).toEqual({ status: 'blocked', reason: 'reserved' });
    for (const patch of [{ name: ` ${base.target.name} ` }, { primaryFocus: 'agriculture' },
      { investmentPresetId: 'basic' }, { settlementId: 'replacement-city' }, { siteId: 'replacement-site' }]) {
      expect(reservePreparedCloudSite({ ...query, cloudSites: null, target: { ...base.target, ...patch } }))
        .toEqual({ status: 'blocked', reason: 'pending_claim_mismatch' });
    }
    expect(query.pendingCloudProjects).toEqual(reserved.pendingCloudProjects);
    expect(Object.isFrozen(query.pendingCloudProjects[0]?.target)).toBe(false);
  });

  it('validates unrelated retired completion provenance before a gated exact replay', () => {
    const project = preparedCloudProject();
    const other = { ...project, target: { ...project.target, projectId: 'retired-other',
      settlementId: 'retired-city', name: 'Retired Cloud' } };
    const otherArrivals = ([0, 1, 2] as const).map(index => ({ ...arrival(index),
      projectId: other.target.projectId, deliveryId: `retired-${index}` }));
    const state = { projects: [], arrivals: [...([0, 1, 2] as const).map(arrival), ...otherArrivals],
      completions: [{ project, completedYear: 2139 }, { project: other, completedYear: 2139 }] };
    const base = { ...preparedCloudArrivalQuery(state, arrival(0)), observedYear: 2139, cloudSites: null };
    expect(applyCloudComponentArrival(base)).toEqual({ status: 'approval_required', reason: 'cloud_sites' });
    for (const corrupted of [
      { ...state, completions: [state.completions[0], { project: other, completedYear: 2112 }] },
      { ...state, arrivals: state.arrivals.filter(fact => fact.deliveryId !== 'retired-2') },
      { ...state, arrivals: state.arrivals.map(fact => fact.deliveryId === 'retired-2'
        ? { ...fact, arrivalYear: 2140 } : fact) },
    ]) expect(applyCloudComponentArrival({ ...base, state: corrupted }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});