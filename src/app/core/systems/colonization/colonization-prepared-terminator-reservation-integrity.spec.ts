import { describe, expect, it } from 'vitest';
import { reservePreparedTerminatorCommission, reservePreparedTerminatorExpansion } from './colonization-prepared-terminator-reservation';
import { syntheticCloudReference, syntheticCommission, syntheticExpansion,
  syntheticReservation, syntheticTerminatorCity } from './colonization-prepared-terminator-test-fixtures';

const rejected = { status: 'rejected', reason: 'invalid_input' };
describe('prepared Terminator reservation whole-fact integrity and replay', () => {
  it('exact own pending replay is unchanged; substituted name/year/city/route never replays', () => {
    const query = syntheticReservation();
    const first = reservePreparedTerminatorCommission(query);
    if (first.status !== 'proposed') throw new Error('expected proposal');
    expect(reservePreparedTerminatorCommission({ ...query, references: first.references }))
      .toEqual({ ...first, changed: false });
    for (const patch of [{ name: 'Other' }, { cityId: 'other' }, { claimedYear: 11 }, { routeId: 'other' }]) {
      expect(reservePreparedTerminatorCommission({ ...query, references: first.references,
        claim: { ...syntheticCommission(), ...patch } })).toEqual({ status: 'blocked', reason: 'duplicate_project' });
    }
  });

  it('rechecks latest city and module facts on exact expansion replay', () => {
    const query = syntheticReservation(true);
    const first = reservePreparedTerminatorExpansion(query);
    if (first.status !== 'proposed') throw new Error('expected proposal');
    expect(reservePreparedTerminatorExpansion({ ...query, references: first.references })).toEqual({ ...first, changed: false });
    expect(reservePreparedTerminatorExpansion({ ...query, references: first.references,
      city: { ...syntheticTerminatorCity(), expansionModules: 3 } })).toEqual(rejected);
    expect(reservePreparedTerminatorExpansion({ ...query, references: first.references,
      city: { ...syntheticTerminatorCity(), id: 'other' } })).toEqual(rejected);
    expect(reservePreparedTerminatorExpansion({ ...query, references: first.references,
      claim: { ...syntheticExpansion(), claimedYear: 26 } })).toEqual({ status: 'blocked', reason: 'duplicate_project' });
  });

  it('never reuses persisted retired or cross-kind project IDs', () => {
    const query = syntheticReservation();
    const cloud = syntheticCloudReference();
    if (cloud.kind !== 'cloud_construction') throw new Error('fixture');
    for (const phase of ['pending', 'retired']) {
      expect(reservePreparedTerminatorCommission({ ...query, references: [{ ...cloud, phase,
        target: { ...cloud.target, projectId: 'test-commission' } }] }))
        .toEqual({ status: 'blocked', reason: 'duplicate_project' });
    }
    const expansionQuery = syntheticReservation(true);
    expect(reservePreparedTerminatorExpansion({ ...expansionQuery, references: [
      { kind: 'terminator_expansion', phase: 'retired', claim: syntheticExpansion() }] }))
      .toEqual({ status: 'blocked', reason: 'duplicate_project' });
    expect(reservePreparedTerminatorCommission({ ...query, city: syntheticTerminatorCity(), references: [
      { kind: 'terminator_commission', phase: 'retired', claim: syntheticCommission() }] }))
      .toEqual({ status: 'blocked', reason: 'duplicate_project' });
  });

  it('rejects duplicate/cross-kind IDs and unrelated invalid projections/references', () => {
    const query = syntheticReservation(true);
    const cloud = syntheticCloudReference();
    for (const references of [[cloud, cloud], [cloud, null],
      [{ kind: 'terminator_expansion', phase: 'pending', claim: syntheticExpansion('duplicate') },
        { kind: 'terminator_commission', phase: 'pending', claim: { ...syntheticCommission(), projectId: 'duplicate' } }]]) {
      expect(reservePreparedTerminatorExpansion({ ...query, references })).toEqual(rejected);
    }
    for (const identity of [{ id: 'other', name: 'Other', planetId: 'venus', population: -1 },
      { id: 'other', name: 'Other', planetId: 'venus', population: 0, tier: 'pioneer' }]) {
      expect(reservePreparedTerminatorExpansion({ ...query, identities: [identity] })).toEqual(rejected);
    }
    const identity = { id: 'other', name: 'Other', planetId: 'venus', population: 0 };
    expect(reservePreparedTerminatorExpansion({ ...query, identities: [identity, identity] })).toEqual(rejected);
  });

  it('rejects incoherent unrelated owner, date, route, world, overcapacity and pending count facts', () => {
    const query = syntheticReservation(true);
    for (const patch of [{ cityId: 'other' }, { routeId: 'other' }, { claimedYear: 19 }, { planetId: 'mars' }]) {
      expect(reservePreparedTerminatorExpansion({ ...query, references: [
        { kind: 'terminator_expansion', phase: 'pending', claim: { ...syntheticExpansion('other-project'), ...patch } }] }))
        .toEqual(rejected);
    }
    expect(reservePreparedTerminatorExpansion({ ...query, city: { ...syntheticTerminatorCity(), population: 101 } })).toEqual(rejected);
    expect(reservePreparedTerminatorExpansion({ ...query, references: Array.from({ length: 4 }, (_, index) =>
      ({ kind: 'terminator_expansion', phase: 'pending', claim: syntheticExpansion(String(index)) })) })).toEqual(rejected);
    expect(reservePreparedTerminatorExpansion({ ...query, references: [
      { kind: 'terminator_commission', phase: 'pending', claim: syntheticCommission() }] })).toEqual(rejected);
  });

  it('does not infer permission from structurally valid zero funding or unlocked-looking IDs', () => {
    const query = syntheticReservation();
    if (!query.definition) throw new Error('fixture');
    const funding = { mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, durationYears: 1 };
    const result = reservePreparedTerminatorCommission({ ...query, definition: {
      ...query.definition, unlockConditionId: 'unlocked', basePackages: query.definition.basePackages.map(item => ({
        ...item, mercuryCost: funding.mercuryCost, durationYears: funding.durationYears,
      })), expansion: funding } });
    expect(result).toMatchObject({ status: 'proposed', funding: 'unfunded' });
    for (const key of ['population', 'tier', 'developmentStage', 'primaryFocus', 'secondaryFocus', 'settlers', 'paidReceipt']) {
      expect(reservePreparedTerminatorCommission({ ...query, claim: { ...syntheticCommission(), [key]: 0 } })).toEqual(rejected);
    }
  });
});