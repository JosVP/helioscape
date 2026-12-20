import { describe, expect, it } from 'vitest';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { reservePreparedTerminatorCommission, reservePreparedTerminatorExpansion } from './colonization-prepared-terminator-reservation';
import { syntheticCloudReference, syntheticCommission, syntheticExpansion,
  syntheticReservation, syntheticTerminatorCity } from './colonization-prepared-terminator-test-fixtures';

const rejected = { status: 'rejected', reason: 'invalid_input' };
describe('prepared immutable UNFUNDED Terminator reservations', () => {
  it('proposes one initial commission without resident/construction/funding facts', () => {
    const result = reservePreparedTerminatorCommission(syntheticReservation());
    expect(result).toEqual({ status: 'proposed', funding: 'unfunded', changed: true,
      references: [{ kind: 'terminator_commission', phase: 'pending', claim: syntheticCommission() }] });
    expect(reservePreparedTerminatorExpansion(syntheticReservation())).toEqual(rejected);
    expect(reservePreparedTerminatorCommission(syntheticReservation(true))).toEqual(rejected);
  });

  it('requires explicit null approval and rejects malformed dependencies/identities first', () => {
    const query = syntheticReservation();
    expect(reservePreparedTerminatorCommission({ ...query, definition: null })).toEqual({
      status: 'approval_required', reason: 'terminator_definition' });
    for (const definition of [undefined, {}, [], { routeId: 'test-route' }]) {
      expect(reservePreparedTerminatorCommission({ ...query, definition })).toEqual(rejected);
    }
    expect(reservePreparedTerminatorCommission({ ...query, definition: null, identities: [null] })).toEqual(rejected);
    expect(reservePreparedTerminatorCommission({ ...query, definition: null, references: [null] })).toEqual(rejected);
    expect(reservePreparedTerminatorCommission({ ...query, city: undefined })).toEqual(rejected);
  });

  it('enforces unique commissioned city or pending commission', () => {
    const query = syntheticReservation();
    expect(reservePreparedTerminatorCommission({ ...query, city: syntheticTerminatorCity() }))
      .toEqual({ status: 'blocked', reason: 'unique_city' });
    expect(reservePreparedTerminatorCommission({ ...query,
      references: [{ kind: 'terminator_commission', phase: 'pending', claim: {
        ...syntheticCommission(), projectId: 'existing-commission' } }] }))
      .toEqual({ status: 'blocked', reason: 'unique_city' });
  });

  it('blocks city ID and normalized name collisions against existing and cloud pending/retired facts', () => {
    const query = syntheticReservation();
    for (const identity of [{ id: 'test-city', name: 'Other' }, { id: 'other', name: ' test CITY ' }]) {
      expect(reservePreparedTerminatorCommission({ ...query,
        identities: [{ ...identity, planetId: 'venus', population: 0,
          progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } }] }))
        .toMatchObject({ status: 'blocked' });
    }
    const cloud = syntheticCloudReference();
    if (cloud.kind !== 'cloud_construction') throw new Error('fixture');
    for (const phase of ['pending', 'retired']) {
      for (const target of [{ ...cloud.target, settlementId: 'test-city' }, { ...cloud.target, name: 'Test City' }]) {
        expect(reservePreparedTerminatorCommission({ ...query, references: [{ ...cloud, phase, target }] }))
          .toMatchObject({ status: 'blocked' });
      }
    }
  });

  it('allows expansion of exact existing city or pending initial commission only', () => {
    expect(reservePreparedTerminatorExpansion(syntheticReservation(true))).toMatchObject({ status: 'proposed', funding: 'unfunded' });
    const query = syntheticReservation(true);
    expect(reservePreparedTerminatorExpansion({ ...query, city: null })).toEqual({ status: 'blocked', reason: 'owner_mismatch' });
    expect(reservePreparedTerminatorExpansion({ ...query, city: null,
      references: [{ kind: 'terminator_commission', phase: 'pending', claim: syntheticCommission() }] }))
      .toMatchObject({ status: 'proposed', funding: 'unfunded' });
    for (const patch of [{ cityId: 'other' }, { routeId: 'other' }, { claimedYear: 19 }]) {
      expect(reservePreparedTerminatorExpansion({ ...query, claim: { ...syntheticExpansion(), ...patch } }))
        .toEqual({ status: 'blocked', reason: 'owner_mismatch' });
    }
  });

  it('counts completed and pending modules, including claims before commissioning', () => {
    const query = syntheticReservation(true);
    const references = [0, 1].map(index => ({ kind: 'terminator_expansion', phase: 'pending',
      claim: syntheticExpansion(`existing-${index}`) }));
    expect(reservePreparedTerminatorExpansion({ ...query, references })).toMatchObject({ status: 'proposed' });
    expect(reservePreparedTerminatorExpansion({ ...query, city: { ...syntheticTerminatorCity(), expansionModules: 1 }, references }))
      .toEqual({ status: 'blocked', reason: 'module_limit' });
    expect(reservePreparedTerminatorExpansion({ ...query, city: { ...syntheticTerminatorCity(), expansionModules: 3 } }))
      .toEqual({ status: 'blocked', reason: 'module_limit' });
    const definition = { ...query.definition, maximumExpansionModules: 0 };
    expect(reservePreparedTerminatorExpansion({ ...query, definition })).toEqual({ status: 'blocked', reason: 'module_limit' });
    expect(reservePreparedTerminatorExpansion({ ...query, city: null, references: [
      { kind: 'terminator_commission', phase: 'pending', claim: syntheticCommission() }, ...references,
      { kind: 'terminator_expansion', phase: 'pending', claim: syntheticExpansion('third') }],
    })).toEqual({ status: 'blocked', reason: 'module_limit' });
  });

  it('returns copied deep-frozen proposals and preserves frozen JSON checkpoints', () => {
    const query = freezeColonizationContracts({ ...syntheticReservation(), references: [syntheticCloudReference()] });
    const before = JSON.stringify(query);
    const result = reservePreparedTerminatorCommission(query);
    if (result.status !== 'proposed') throw new Error('expected proposal');
    expect(Object.isFrozen(result.references)).toBe(true);
    expect(result.references[0]).not.toBe(query.references[0]);
    const added = result.references[1];
    if (!added || added.kind === 'cloud_construction') throw new Error('expected claim');
    expect(Object.isFrozen(added.claim)).toBe(true);
    expect(reservePreparedTerminatorCommission(JSON.parse(before))).toEqual(result);
    expect(JSON.stringify(query)).toBe(before);
  });
});