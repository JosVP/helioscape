import { describe, expect, it } from 'vitest';
import { isPreparedCloudArrivalQuery, isPreparedCloudBuildProject } from './colonization-prepared-cloud-build.validation';
import { applyCloudComponentArrival } from '../systems/colonization/colonization-prepared-cloud-arrival';
import { preparedCloudArrival, preparedCloudArrivalQuery, preparedCloudProject } from '../systems/colonization/colonization-prepared-cloud-test-fixtures';

describe('prepared cloud build provenance boundary', () => {
  it('requires full target, positive safe committed count and coherent three authored IDs', () => {
    const project = preparedCloudProject();
    expect(isPreparedCloudBuildProject(project)).toBe(true);
    for (const settlersCommitted of [0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(isPreparedCloudBuildProject({ ...project, settlersCommitted })).toBe(false);
    }
    for (const requiredComponentIds of [[], project.requiredComponentIds.slice(0, 2),
      [...project.requiredComponentIds, 'fourth'], [project.requiredComponentIds[0], project.requiredComponentIds[0], 'third']]) {
      expect(isPreparedCloudBuildProject({ ...project, requiredComponentIds })).toBe(false);
    }
    const base = preparedCloudArrivalQuery();
    expect(isPreparedCloudArrivalQuery({ ...base, requiredComponentIds: ['invented-a', 'invented-b', 'invented-c'] })).toBe(false);
    expect(isPreparedCloudArrivalQuery({ ...base, requiredComponentIds: [...base.requiredComponentIds].reverse() })).toBe(true);
  });

  it.each([{ projectId: 'unknown-project' }, { planetId: 'mars' }, { componentId: 'unrequired-part' },
    { arrivalYear: 2100 }, { launchedYear: 2099 }, { arrivalYear: 2201 }, { launchedYear: NaN }])(
    'rejects unknown, fabricated or incoherent arrival %j', patch => {
      const base = preparedCloudArrivalQuery();
      expect(applyCloudComponentArrival({ ...base, arrival: { ...base.arrival, ...patch } })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    });

  it.each(['cloudSites', 'focusDefinitions', 'investmentPresets', 'namePolicy'] as const)(
    'gates missing %s, rejects malformed future/stale facts before gate or duplicate no-op', key => {
      const base = preparedCloudArrivalQuery();
      const query = { ...base, [key]: null };
      expect(applyCloudComponentArrival(query).status).toBe('approval_required');
      expect(applyCloudComponentArrival({ ...query, state: { ...base.state, arrivals: [
        { ...preparedCloudArrival(1), arrivalYear: 2201 }] } })).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(applyCloudComponentArrival({ ...query, [key]: undefined })).toEqual({ status: 'rejected', reason: 'invalid_input' });
      const duplicate = { ...query, state: { ...base.state, arrivals: [base.arrival,
        { ...preparedCloudArrival(1), launchedYear: 2099 }] } };
      expect(applyCloudComponentArrival(duplicate)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    });

  it('rejects conflicting unrelated facts and duplicate state identities before a replay', () => {
    const base = preparedCloudArrivalQuery();
    for (const state of [{ ...base.state, projects: [...base.state.projects, preparedCloudProject()] },
      { ...base.state, arrivals: [base.arrival, base.arrival] },
      { ...base.state, arrivals: [base.arrival, { ...base.arrival, deliveryId: 'different', arrivalYear: 2110 }] },
      { ...base.state, projects: [{ ...preparedCloudProject(), startedYear: 2201 }] },
      { ...base.state, projects: [{ ...preparedCloudProject(), target: { ...preparedCloudProject().target, siteId: 'invented-site' } }] }]) {
      expect(applyCloudComponentArrival({ ...base, state })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('rejects forged completion IDs/dates, incomplete proof and active+completed duplicates', () => {
    const base = preparedCloudArrivalQuery();
    const project = preparedCloudProject();
    const valid = { projects: [], arrivals: [0, 1, 2].map(preparedCloudArrival),
      completions: [{ project, completedYear: 2107 }] };
    expect(isPreparedCloudArrivalQuery({ ...base, state: valid })).toBe(true);
    for (const state of [{ ...valid, completions: [{ project, completedYear: 2200 }] },
      { ...valid, arrivals: valid.arrivals.slice(0, 2) }, { ...valid, projects: [project] },
      { ...valid, completions: [{ project: { ...project, target: { ...project.target, projectId: 'forged' } }, completedYear: 2107 }] }]) {
      expect(applyCloudComponentArrival({ ...base, state })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('requires exact fields and rejects getters, symbols, inherited or hostile arrays without reads', () => {
    const base = preparedCloudArrivalQuery();
    let reads = 0;
    const arrival = { ...base.arrival };
    Object.defineProperty(arrival, 'arrivalYear', { enumerable: true, get: () => { reads++; return 2105; } });
    expect(isPreparedCloudArrivalQuery({ ...base, arrival })).toBe(false);
    expect(reads).toBe(0);
    expect(isPreparedCloudArrivalQuery(Object.create(base))).toBe(false);
    expect(isPreparedCloudArrivalQuery({ ...base, [Symbol('extra')]: 1 })).toBe(false);
    const projects = [preparedCloudProject()];
    Object.setPrototypeOf(projects, { every: () => { reads++; return true; } });
    expect(isPreparedCloudArrivalQuery({ ...base, state: { ...base.state, projects } })).toBe(false);
    expect(reads).toBe(0);
    for (const key of Object.keys(base)) {
      const missing: Record<string, unknown> = { ...base };
      delete missing[key];
      expect(isPreparedCloudArrivalQuery(missing)).toBe(false);
    }
  });

  it('rejects same-site, same-city or same-name concurrent projects even with missing dependencies', () => {
    const base = preparedCloudArrivalQuery();
    const first = preparedCloudProject();
    const second = { ...first, target: { ...first.target, projectId: 'other-project', settlementId: 'other-city',
      siteId: 'venus-cloud-site-equator', name: 'Other Cloud' } };
    for (const patch of [{ siteId: first.target.siteId }, { settlementId: first.target.settlementId },
      { name: first.target.name.toUpperCase() }]) {
      expect(applyCloudComponentArrival({ ...base, cloudSites: null, state: { ...base.state,
        projects: [first, { ...second, target: { ...second.target, ...patch } }] } })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });
});