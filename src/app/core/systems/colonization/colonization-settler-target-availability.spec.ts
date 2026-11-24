import { describe, expect, it } from 'vitest';
import { getSettlerTargetAvailability } from './colonization-settler-target-availability';
import { cloudSettlerQuery, cloudSettlerResident, ordinarySettlerQuery,
  ordinarySettlerTarget } from './colonization-settler-test-fixtures';

describe('PREPARED UNFUNDED target availability', () => {
  it('recognizes owned ordinary reservation without mutating/releasing current claim', () => {
    const input = ordinarySettlerQuery();
    const before = structuredClone(input);
    const result = getSettlerTargetAvailability(input);
    expect(result).toEqual({ status: 'available' });
    expect(Object.isFrozen(result)).toBe(true);
    expect(input).toEqual(before);
    expect(Object.isFrozen(input)).toBe(false);
    expect(Object.isFrozen(input.ordinaryReach?.state.reservations)).toBe(false);
  });

  it('allows own first root, including zero ordinary anchors; project itself is not an anchor', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    const input = { ...base, settlements: [], ordinaryReach: { ...base.ordinaryReach,
      state: { ...base.ordinaryReach.state, residents: [] } } };
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'available' });
    expect(input.ordinaryReach.state.residents).toEqual([]);
    expect(input.ordinaryReach.state.reservations).toHaveLength(1);
  });

  it('pending ordinary projects never extend reach; unrelated claims stay blockers in hypothetical view', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    const target = { ...ordinarySettlerTarget(), regionId: 'e' };
    const other = { ...target, projectId: 'project-c', settlementId: 'future-c', settlementName: 'Other Home', regionId: 'c' };
    const input = { ...base, target,
      pendingOrdinaryProjects: [{ target: { ...target }, reservationId: 'claim-e' }, { target: other, reservationId: 'claim-c' }],
      ordinaryReach: { ...base.ordinaryReach, state: { ...base.ordinaryReach.state, reservations: [
        { id: 'claim-e', kind: 'ordinary_founding', planetId: 'mars', regionId: 'e' },
        { id: 'claim-c', kind: 'ordinary_founding', planetId: 'mars', regionId: 'c' },
      ] } }, ordinaryEnvironmentPermission: { ...base.ordinaryEnvironmentPermission, planetId: 'mars',
        regionId: 'e', environment: 'surface', eligibility: { eligible: true } } };
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'blocked', reason: 'unreachable' });
    expect(input.ordinaryReach.state.reservations.map(item => item.id)).toEqual(['claim-e', 'claim-c']);
  });

  it('environmental permission is explicit, current, scoped and never inferred from focus/stars', () => {
    const base = ordinarySettlerQuery();
    expect(getSettlerTargetAvailability({ ...base, ordinaryEnvironmentPermission: null }))
      .toEqual({ status: 'approval_required', reason: 'environment_permission' });
    expect(getSettlerTargetAvailability({ ...base, ordinaryEnvironmentPermission: {
      planetId: 'mars', regionId: 'b', environment: 'surface', eligibility: { eligible: false, reason: 'Current sealed world' },
    } })).toEqual({ status: 'blocked', reason: 'environment_ineligible' });
    expect(getSettlerTargetAvailability({ ...base, ordinaryEnvironmentPermission: {
      planetId: 'mars', regionId: 'c', environment: 'surface', eligibility: { eligible: true },
    } })).toEqual({ status: 'blocked', reason: 'environment_ineligible' });
  });

  it.each(['focusDefinitions', 'investmentPresets', 'namePolicy', 'ordinaryReach'] as const)(
    'missing %s gates with no default or authorization', key => {
      const reasons = { focusDefinitions: 'focus_definitions', investmentPresets: 'investment_presets',
        namePolicy: 'name_policy', ordinaryReach: 'reach_facts' };
      expect(getSettlerTargetAvailability({ ...ordinarySettlerQuery(), [key]: null }))
        .toEqual({ status: 'approval_required', reason: reasons[key] });
    });

  it('cloud claims resolve authored site + complete project payload independently of ordinary reach', () => {
    const input = cloudSettlerQuery();
    const before = structuredClone(input);
    expect(getSettlerTargetAvailability(input)).toEqual({ status: 'available' });
    expect(getSettlerTargetAvailability({ ...input, cloudSites: null }))
      .toEqual({ status: 'approval_required', reason: 'cloud_sites' });
    expect(getSettlerTargetAvailability({ ...input, pendingCloudProjects: [] }))
      .toEqual({ status: 'blocked', reason: 'pending_claim_missing' });
    expect(input).toEqual(before);
  });

  it('existing targets resolve latest ordinary/cloud records by ID/world without copying arrivals', () => {
    for (const base of [ordinarySettlerQuery(), cloudSettlerQuery()]) {
      const target = { kind: 'existing_settlement', planetId: base.target.planetId, settlementId: 'home' };
      const input = { ...base, target };
      expect(getSettlerTargetAvailability(input)).toEqual({ status: 'available' });
      expect(getSettlerTargetAvailability({ ...input, settlements: base.settlements.map(record => ({
        ...record, name: 'Renamed Home', population: 999,
      })) })).toEqual({ status: 'available' });
      expect(Object.keys(target).sort()).toEqual(['kind', 'planetId', 'settlementId']);
      expect(getSettlerTargetAvailability({ ...input, target: { ...target, settlementId: 'unknown' } }))
        .toEqual({ status: 'blocked', reason: 'unknown_settlement' });
    }
  });

  it('existing cloud record cannot serve as ordinary reach anchor', () => {
    const base = cloudSettlerQuery();
    const cloud = cloudSettlerResident();
    const target = { ...ordinarySettlerTarget(), planetId: 'venus' as const, regionId: 'e' };
    const graph = { planetId: 'venus', regions: ['a', 'e'].map(id => ({ id, planetId: 'venus', neighborRegionIds: [] })) };
    expect(getSettlerTargetAvailability({ ...base, target,
      pendingCloudProjects: [], pendingOrdinaryProjects: [{ target, reservationId: 'claim-e' }],
      ordinaryReach: { graph, state: { residents: [{ id: cloud.id, kind: 'cloud', planetId: 'venus' }],
        reservations: [{ id: 'claim-e', kind: 'ordinary_founding', planetId: 'venus', regionId: 'e' }] } },
      ordinaryEnvironmentPermission: { planetId: 'venus', regionId: 'e', environment: 'surface', eligibility: { eligible: true } },
    })).toEqual({ status: 'available' });
  });

  it('JSON roundtrip preserves prepared metadata only; immutable snapshots remain untouched', () => {
    for (const input of [ordinarySettlerQuery(), cloudSettlerQuery()]) {
      const copy: unknown = JSON.parse(JSON.stringify(input));
      expect(getSettlerTargetAvailability(copy)).toEqual(getSettlerTargetAvailability(input));
      Object.freeze(input.settlements); Object.freeze(input.pendingOrdinaryProjects);
      Object.freeze(input.pendingCloudProjects); Object.freeze(input);
      expect(getSettlerTargetAvailability(input).status).toBe('available');
    }
  });
});