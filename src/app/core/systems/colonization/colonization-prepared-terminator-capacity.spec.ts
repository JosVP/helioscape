import { describe, expect, it } from 'vitest';
import { isPreparedTerminatorCapacityQuery } from '../../models/colonization-prepared-terminator-capacity.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { getPreparedTerminatorCapacity, getPreparedTerminatorExpansionSlots } from './colonization-prepared-terminator-capacity';
import { syntheticCapacity, syntheticExpansion, syntheticTerminatorDefinition } from './colonization-prepared-terminator-test-fixtures';

const rejected = { status: 'rejected', reason: 'invalid_input' };
describe('prepared Terminator capacity and slots', () => {
  it('adds completed modules only, reserving pending claims without adding residents/capacity', () => {
    const query = syntheticCapacity();
    const pending = { ...query, city: { ...query.city, expansionModules: 1, population: 125 },
      pendingExpansions: [syntheticExpansion()] };
    expect(getPreparedTerminatorCapacity(pending)).toEqual({ status: 'ready', value: 125 });
    expect(getPreparedTerminatorExpansionSlots(pending)).toEqual({ status: 'ready', value: 1 });
    expect(getPreparedTerminatorExpansionSlots({ ...pending,
      pendingExpansions: [syntheticExpansion(), syntheticExpansion('second')] })).toEqual({ status: 'ready', value: 0 });
  });

  it('requires explicit null, rejects missing/malformed definition before approval result', () => {
    const query = syntheticCapacity();
    expect(getPreparedTerminatorCapacity({ ...query, definition: null })).toEqual({
      status: 'approval_required', reason: 'terminator_definition' });
    for (const definition of [undefined, {}, [], false]) {
      expect(getPreparedTerminatorCapacity({ ...query, definition })).toEqual(rejected);
    }
    expect(getPreparedTerminatorCapacity({ ...query, definition: null, pendingExpansions: [null] })).toEqual(rejected);
    expect(getPreparedTerminatorCapacity({ ...query, definition: null,
      pendingExpansions: [{ ...syntheticExpansion(), cityId: 'other' }] })).toEqual(rejected);
  });

  it('supports zero modules/max modules and exact largest safe capacity without clamping', () => {
    const query = syntheticCapacity();
    const definition = { ...syntheticTerminatorDefinition(), basePopulationCapacity: 1,
      expansionPopulationCapacity: 1, maximumExpansionModules: Number.MAX_SAFE_INTEGER - 1 };
    const city = { ...query.city, expansionModules: definition.maximumExpansionModules, population: Number.MAX_SAFE_INTEGER };
    expect(getPreparedTerminatorCapacity({ ...query, definition, city })).toEqual({ status: 'ready', value: Number.MAX_SAFE_INTEGER });
    expect(getPreparedTerminatorExpansionSlots({ ...query, definition, city })).toEqual({ status: 'ready', value: 0 });
    expect(getPreparedTerminatorCapacity({ ...query, definition: { ...definition,
      maximumExpansionModules: Number.MAX_SAFE_INTEGER }, city })).toEqual(rejected);
    expect(getPreparedTerminatorExpansionSlots({ ...query, definition: { ...query.definition,
      ...syntheticTerminatorDefinition(), maximumExpansionModules: 0 } })).toEqual({ status: 'ready', value: 0 });
  });

  it('rejects current overcapacity, overcompleted and overreserved modules', () => {
    const query = syntheticCapacity();
    for (const city of [{ ...query.city, population: 101 }, { ...query.city, expansionModules: 4 },
      { ...query.city, expansionModules: 0.5 }, { ...query.city, routeId: 'other' },
      { ...query.city, planetId: 'mars' }]) expect(getPreparedTerminatorCapacity({ ...query, city })).toEqual(rejected);
    expect(getPreparedTerminatorCapacity({ ...query,
      pendingExpansions: Array.from({ length: 4 }, (_, index) => syntheticExpansion(String(index))) })).toEqual(rejected);
  });

  it('rejects duplicate, wrong city/route/world, stale or ordinary-field pending claims', () => {
    const query = syntheticCapacity();
    expect(getPreparedTerminatorCapacity({ ...query,
      pendingExpansions: [syntheticExpansion(), syntheticExpansion()] })).toEqual(rejected);
    for (const patch of [{ cityId: 'other' }, { routeId: 'other' }, { planetId: 'mars' },
      { claimedYear: 19 }, { population: 0 }, { tier: 'developed' }]) {
      const input = { ...query, pendingExpansions: [{ ...syntheticExpansion(), ...patch }] };
      expect(isPreparedTerminatorCapacityQuery(input)).toBe(false);
      expect(getPreparedTerminatorExpansionSlots(input)).toEqual(rejected);
    }
  });

  it('preserves frozen inputs and JSON checkpoints', () => {
    const query = freezeColonizationContracts({ ...syntheticCapacity(), pendingExpansions: [syntheticExpansion()] });
    const before = JSON.stringify(query);
    const checkpoint: unknown = JSON.parse(before);
    expect(getPreparedTerminatorCapacity(checkpoint)).toEqual(getPreparedTerminatorCapacity(query));
    expect(getPreparedTerminatorExpansionSlots(checkpoint)).toEqual(getPreparedTerminatorExpansionSlots(query));
    expect(JSON.stringify(query)).toBe(before);
    expect(Object.isFrozen(getPreparedTerminatorCapacity(query))).toBe(true);
  });
});