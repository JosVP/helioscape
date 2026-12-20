import { describe, expect, it } from 'vitest';
import type { PreparedCloudCompletionBook } from '../../models/colonization-prepared-cloud-build.model';
import { applyCloudComponentArrival } from './colonization-prepared-cloud-arrival';
import { preparedCloudArrival, preparedCloudArrivalQuery, preparedCloudProject } from './colonization-prepared-cloud-test-fixtures';

function complete(order: readonly number[]): PreparedCloudCompletionBook {
  let state = preparedCloudArrivalQuery().state;
  let proposals = 0;
  for (const index of order) {
    const query = preparedCloudArrivalQuery(state, preparedCloudArrival(index));
    const before = structuredClone(query);
    const result = applyCloudComponentArrival(query);
    expect(query).toEqual(before);
    expect(Object.isFrozen(query)).toBe(false);
    if (result.status !== 'proposed') throw new Error('Missing arrival proposal');
    if (result.completionProposal) {
      proposals++;
      expect(result.completionProposal).toEqual({ kind: 'cloud', id: 'cloud-settlement-1', name: 'Cloud Horizon',
        planetId: 'venus', siteId: 'venus-cloud-site-north', primaryFocus: 'city', population: 17,
        progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } }, foundedYear: 2107 });
    }
    state = result.state;
    expect(Object.isFrozen(state.arrivals)).toBe(true);
    expect(Object.isFrozen(state.arrivals[0])).toBe(true);
  }
  expect(proposals).toBe(1);
  return state;
}

describe('prepared cloud actual arrival completion', () => {
  it.each([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]])(
    'completes once at latest actual arrival in order %j', (...order) => {
      const state = complete(order);
      expect(state.projects).toEqual([]);
      expect(state.completions).toEqual([{ project: preparedCloudProject(), completedYear: 2107 }]);
      expect(Object.isFrozen(state.completions[0].project.target)).toBe(true);
      expect(Object.isFrozen(state.completions[0].project.requiredComponentIds)).toBe(true);
    });

  it('preserves Agriculture focus, count, distinct city/project IDs and full target', () => {
    const base = preparedCloudArrivalQuery();
    const project = { ...preparedCloudProject(), target: { ...preparedCloudProject().target, primaryFocus: 'agriculture' as const } };
    const result = applyCloudComponentArrival({ ...base, state: { projects: [project],
      arrivals: [preparedCloudArrival(0), preparedCloudArrival(1)], completions: [] }, arrival: preparedCloudArrival(2) });
    expect(result).toMatchObject({ status: 'proposed', completionProposal: { id: 'cloud-settlement-1', population: 17,
      primaryFocus: 'agriculture', foundedYear: 2107 } });
    if (result.status !== 'proposed') throw new Error('Missing completion');
    expect(result.state.completions[0].project).toEqual(project);
  });

  it('makes exact full-fact repeats immutable no-ops before and after project retirement', () => {
    const query = preparedCloudArrivalQuery();
    const first = applyCloudComponentArrival(query);
    if (first.status !== 'proposed') throw new Error('Missing first');
    const repeat = applyCloudComponentArrival(preparedCloudArrivalQuery(first.state));
    expect(repeat).toMatchObject({ status: 'proposed', changed: false, completionProposal: null });
    if (repeat.status !== 'proposed') throw new Error('Missing repeat');
    expect(repeat.state).toEqual(first.state);
    expect(repeat.state).not.toBe(first.state);
    const completed = complete([2, 1, 0]);
    const replay = applyCloudComponentArrival(preparedCloudArrivalQuery(completed));
    expect(replay).toMatchObject({ status: 'proposed', changed: false, completionProposal: null, state: completed });
    // Book contains no live city: absence/descent cannot recreate the resident proposal.
    expect(completed).not.toHaveProperty('settlements');
  });

  it('does not count multiple exact component deliveries as a missing third component', () => {
    let state = preparedCloudArrivalQuery().state;
    for (const arrival of [preparedCloudArrival(0), { ...preparedCloudArrival(0), deliveryId: 'copy-0' }, preparedCloudArrival(1)]) {
      const result = applyCloudComponentArrival(preparedCloudArrivalQuery(state, arrival));
      expect(result).toMatchObject({ status: 'proposed', completionProposal: null });
      if (result.status !== 'proposed') throw new Error('Missing partial');
      state = result.state;
    }
    expect(state.arrivals).toHaveLength(3);
    expect(state.completions).toEqual([]);
    expect(state.projects).toHaveLength(1);
    const result = applyCloudComponentArrival(preparedCloudArrivalQuery(state, preparedCloudArrival(2)));
    expect(result).toMatchObject({ status: 'proposed', completionProposal: { foundedYear: 2107 } });
  });

  it('rejects conflicting delivery identity or ambiguous component dates including late earlier facts', () => {
    const completed = complete([0, 1, 2]);
    for (const arrival of [{ ...preparedCloudArrival(0), arrivalYear: 2110 },
      { ...preparedCloudArrival(0), componentId: preparedCloudArrival(1).componentId },
      { ...preparedCloudArrival(2), deliveryId: 'late-earlier', arrivalYear: 2104 },
      { ...preparedCloudArrival(2), deliveryId: 'late-later', arrivalYear: 2110 },
      { ...preparedCloudArrival(0), deliveryId: 'new-launch', launchedYear: 2100 }]) {
      expect(applyCloudComponentArrival(preparedCloudArrivalQuery(completed, arrival))).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    const copy = applyCloudComponentArrival(preparedCloudArrivalQuery(completed, { ...preparedCloudArrival(2), deliveryId: 'exact-copy' }));
    expect(copy).toMatchObject({ status: 'proposed', changed: true, completionProposal: null });
    if (copy.status !== 'proposed') throw new Error('Missing exact-copy facts');
    expect(copy.state.completions).toEqual(completed.completions);
  });

  it('supports prepared JSON checkpoints, not active save-schema claims', () => {
    const completed = complete([1, 0, 2]);
    const checkpoint: unknown = JSON.parse(JSON.stringify(preparedCloudArrivalQuery(completed)));
    expect(applyCloudComponentArrival(checkpoint)).toMatchObject({ status: 'proposed', changed: false, completionProposal: null });
  });

  it('keeps concurrent same-focus sites and project component sets independent', () => {
    const first = preparedCloudProject();
    const second = { ...first, target: { ...first.target, projectId: 'second-project', settlementId: 'second-city',
      name: 'Second Cloud', siteId: 'venus-cloud-site-equator' } };
    let state: PreparedCloudCompletionBook = { projects: [first, second], arrivals: [], completions: [] };
    let proposals = 0;
    for (const [projectId, index] of [[first.target.projectId, 0], [second.target.projectId, 2],
      [first.target.projectId, 1], [second.target.projectId, 1], [second.target.projectId, 0],
      [first.target.projectId, 2]] as const) {
      const arrival = { ...preparedCloudArrival(index), projectId, deliveryId: `${projectId}-${index}` };
      const result = applyCloudComponentArrival(preparedCloudArrivalQuery(state, arrival));
      if (result.status !== 'proposed') throw new Error('Missing independent proposal');
      if (result.completionProposal) proposals++;
      state = result.state;
    }
    expect(proposals).toBe(2);
    expect(state.completions.map(fact => fact.project.target.settlementId)).toEqual(['second-city', 'cloud-settlement-1']);
    expect(state.completions.every(fact => fact.completedYear === 2107)).toBe(true);
    expect(applyCloudComponentArrival(preparedCloudArrivalQuery(state, { ...preparedCloudArrival(0),
      projectId: second.target.projectId, deliveryId: `${first.target.projectId}-0` }))).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});