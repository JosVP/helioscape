import { describe, expect, it } from 'vitest';
import { isPreparedCloudSiteQuery } from '../../models/colonization-prepared-cloud-claim.validation';
import { getCloudSiteAvailability, reservePreparedCloudSite } from './colonization-prepared-cloud-site';
import { preparedCloudSiteQuery } from './colonization-prepared-cloud-test-fixtures';

describe('prepared cloud structural site claims', () => {
  it.each(['agriculture', 'city'] as const)('accepts %s primary, immutable unfunded proposal only', primaryFocus => {
    const base = preparedCloudSiteQuery();
    const query = { ...base, target: { ...base.target, primaryFocus } };
    const before = structuredClone(query);
    expect(getCloudSiteAvailability(query)).toEqual({ status: 'available' });
    const result = reservePreparedCloudSite(query);
    expect(result).toMatchObject({ status: 'proposed', funding: 'unfunded', changed: true });
    if (result.status !== 'proposed') throw new Error('Missing proposal');
    expect(result.pendingCloudProjects).toEqual([{ target: query.target }]);
    expect(Object.isFrozen(result.pendingCloudProjects[0].target)).toBe(true);
    expect(result.pendingCloudProjects[0].target).not.toBe(query.target);
    expect(query).toEqual(before);
    expect(Object.isFrozen(query.target)).toBe(false);
    expect(result).not.toHaveProperty('settlers');
  });

  it('blocks occupied and reserved sites, even the same city identity', () => {
    const query = preparedCloudSiteQuery();
    const resident = { kind: 'cloud', planetId: 'venus', id: query.target.settlementId,
      name: query.target.name, siteId: query.target.siteId, primaryFocus: 'city', population: 17,
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } }, foundedYear: 2100 };
    expect(getCloudSiteAvailability({ ...query, settlements: [resident] })).toEqual({ status: 'blocked', reason: 'occupied' });
    expect(getCloudSiteAvailability({ ...query, pendingCloudProjects: [{ target: {
      ...query.target, projectId: 'other-project', settlementId: 'other-city', name: 'Other City' } }] })).toEqual({
      status: 'blocked', reason: 'reserved' });
  });

  it('accepts several different sites sharing focus and checks existing full-target ownership', () => {
    const query = preparedCloudSiteQuery();
    const first = reservePreparedCloudSite(query);
    if (first.status !== 'proposed' || !query.cloudSites) throw new Error('Missing fixture');
    const owned = { ...query, pendingCloudProjects: first.pendingCloudProjects };
    expect(getCloudSiteAvailability(owned)).toEqual({ status: 'available' });
    expect(reservePreparedCloudSite(owned)).toMatchObject({ status: 'proposed', changed: false });
    for (const field of [{ name: 'Changed Name' }, { settlementId: 'different' }, { primaryFocus: 'agriculture' },
      { siteId: query.cloudSites[1].id }, { investmentPresetId: 'basic' }]) {
      expect(getCloudSiteAvailability({ ...owned, target: { ...query.target, ...field } })).toEqual({
        status: 'blocked', reason: 'pending_claim_mismatch' });
    }
    const second = reservePreparedCloudSite({ ...owned, target: { ...query.target, projectId: 'second-project',
      settlementId: 'second-city', name: 'Second City', siteId: query.cloudSites[1].id } });
    expect(second).toMatchObject({ status: 'proposed', changed: true });
    if (second.status !== 'proposed') throw new Error('Missing second proposal');
    expect(second.pendingCloudProjects).toHaveLength(2);
    expect(first.pendingCloudProjects).toHaveLength(1);
  });

  it('blocks city/name collision across different sites and ordinary projects', () => {
    const query = preparedCloudSiteQuery();
    const resident = { kind: 'ordinary', planetId: 'venus', id: query.target.settlementId, name: 'Surface Home',
      regionId: 'surface-a', environment: 'surface', primaryFocus: 'city', population: 10, foundedYear: 2000,
      secondaryFocus: null, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
    expect(getCloudSiteAvailability({ ...query, settlements: [resident] })).toEqual({ status: 'blocked', reason: 'duplicate_identity' });
    expect(getCloudSiteAvailability({ ...query, settlements: [{ ...resident, id: 'other', name: ' CLOUD HORIZON ' }] })).toEqual({
      status: 'blocked', reason: 'duplicate_name' });
    const ordinary = { kind: 'ordinary_founding', planetId: 'venus', projectId: query.target.projectId,
      settlementId: 'surface-city', settlementName: 'Surface Future', regionId: 'surface-b', environment: 'surface',
      primaryFocus: 'city', investmentPresetId: 'standard' };
    expect(getCloudSiteAvailability({ ...query, pendingOrdinaryProjects: [{ target: ordinary, reservationId: 'ordinary-reservation' }] }))
      .toEqual({ status: 'blocked', reason: 'duplicate_identity' });
  });

  it.each(['cloudSites', 'focusDefinitions', 'investmentPresets', 'namePolicy'] as const)(
    'gates missing %s but rejects malformed supplied records first', key => {
      const query = { ...preparedCloudSiteQuery(), [key]: null };
      expect(getCloudSiteAvailability(query).status).toBe('approval_required');
      expect(getCloudSiteAvailability({ ...query, pendingCloudProjects: [{ target: {
        ...query.target, primaryFocus: 'mining' } }] })).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(getCloudSiteAvailability({ ...query, [key]: undefined })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    });

  it('rejects duplicate facts, foreign worlds and malformed future claims before admission', () => {
    const query = preparedCloudSiteQuery();
    for (const value of [{ ...query, target: { ...query.target, planetId: 'mars' } },
      { ...query, pendingCloudProjects: [{ target: query.target }, { target: query.target }] },
      { ...query, target: { ...query.target, primaryFocus: 'mining' } },
      { ...query, cloudSites: [{ ...query.cloudSites?.[0], characteristics: { fertility: 3, habitability: 3, minerals: 1 } }] }]) {
      expect(isPreparedCloudSiteQuery(value)).toBe(false);
      expect(reservePreparedCloudSite(value)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('rejects getters without invocation and supports prepared JSON roundtrip only', () => {
    const query = preparedCloudSiteQuery();
    let reads = 0;
    Object.defineProperty(query.target, 'siteId', { enumerable: true, get: () => { reads++; return 'site'; } });
    expect(getCloudSiteAvailability(query)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(reads).toBe(0);
    const roundtrip: unknown = JSON.parse(JSON.stringify(preparedCloudSiteQuery()));
    expect(reservePreparedCloudSite(roundtrip)).toMatchObject({ status: 'proposed', funding: 'unfunded' });
  });
});