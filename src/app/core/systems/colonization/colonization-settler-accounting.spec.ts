import { describe, expect, it } from 'vitest';
import { getSettlerAccounting } from './colonization-settler-accounting';
import { settlerDraft, settlerFlight } from './colonization-settler-test-fixtures';
import type { SettlerAccountingQuery } from '../../models/colonization-settler.model';

function query(): SettlerAccountingQuery {
  return { unallocatedOnEarth: 5, allocations: [settlerDraft()], inFlight: [settlerFlight()], residentPopulation: 19 };
}

describe('PREPARED unfunded disjoint settler accounting', () => {
  it('counts each supplied bucket exactly once without moving or freezing input people', () => {
    const input = query();
    const before = structuredClone(input);
    const result = getSettlerAccounting(input);
    expect(result).toEqual({ status: 'ready', totals: { unallocated: 5, allocated: 7, inFlight: 11,
      resident: 19, allPeople: 42 } });
    expect(input).toEqual(before);
    expect(Object.isFrozen(input)).toBe(false);
    expect(Object.isFrozen(input.allocations[0])).toBe(false);
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status !== 'ready') throw new Error('Expected ready');
    expect(Object.isFrozen(result.totals)).toBe(true);
    expect(Reflect.set(result.totals, 'allocated', 100)).toBe(false);
  });

  it('retains zero drafts without cancellation and allows completely empty buckets', () => {
    expect(getSettlerAccounting({ unallocatedOnEarth: 0, allocations: [{ ...settlerDraft(), settlers: 0 }],
      inFlight: [], residentPopulation: 0 })).toEqual({ status: 'ready', totals: {
      unallocated: 0, allocated: 0, inFlight: 0, resident: 0, allPeople: 0 } });
  });

  it('conserves exact MAX_SAFE_INTEGER across all buckets', () => {
    const input = { ...query(), unallocatedOnEarth: Number.MAX_SAFE_INTEGER - 37 };
    const result = getSettlerAccounting(input);
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') throw new Error('Expected ready');
    expect(result.totals.allPeople).toBe(Number.MAX_SAFE_INTEGER);
  });

  it.each(['unallocatedOnEarth', 'residentPopulation'] as const)('rejects overflow in %s combination', key => {
    expect(getSettlerAccounting({ ...query(), [key]: Number.MAX_SAFE_INTEGER }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('rejects overflow inside an allocated subtotal, even when Number would absorb one person', () => {
    const first = { ...settlerDraft(), settlers: Number.MAX_SAFE_INTEGER };
    const second = { id: 'other', target: { kind: 'existing_settlement', planetId: 'venus', settlementId: 'other' }, settlers: 1 };
    expect(getSettlerAccounting({ unallocatedOnEarth: 0, allocations: [first, second], inFlight: [], residentPopulation: 0 }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('validates every array before totals: malformed late row beats arithmetic overflow', () => {
    expect(getSettlerAccounting({ ...query(), unallocatedOnEarth: Number.MAX_SAFE_INTEGER,
      inFlight: [settlerFlight(), { ...settlerFlight(), id: 'bad', settlers: 1.5 }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects repeated draft IDs, repeated world/kind target IDs and repeated flight IDs/sources', () => {
    const draft = settlerDraft();
    const flight = settlerFlight();
    for (const input of [
      { ...query(), allocations: [draft, { ...draft, target: flight.target }] },
      { ...query(), allocations: [draft, { ...draft, id: 'other' }] },
      { ...query(), inFlight: [flight, { ...flight, allocationId: 'other' }] },
      { ...query(), inFlight: [flight, { ...flight, id: 'other' }] },
      { ...query(), allocations: [{ ...draft, id: flight.allocationId }] },
    ]) expect(getSettlerAccounting(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('allows distinct sources to the same existing target, never coexisting source drafts', () => {
    const flight = settlerFlight();
    const input = { ...query(), inFlight: [flight, { ...flight, id: 'flight-2', allocationId: 'departed-2' }] };
    expect(getSettlerAccounting(input)).toMatchObject({ status: 'ready', totals: { inFlight: 22, allPeople: 53 } });
    expect(getSettlerAccounting({ ...input, allocations: [{ ...settlerDraft(), id: 'departed-2', settlers: 0 }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('scopes target identities by world and kind, including delimiter-containing IDs', () => {
    const flight = settlerFlight();
    expect(getSettlerAccounting({ ...query(), allocations: [
      { id: 'one', target: flight.target, settlers: 1 },
      { id: 'two', target: { ...flight.target, planetId: 'venus' }, settlers: 2 },
      { ...settlerDraft(), target: { ...settlerDraft().target, projectId: 'home' } },
    ] })).toMatchObject({ status: 'ready', totals: { allocated: 10 } });
  });

  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '3', null, true])('rejects invalid count %s', value => {
    expect(getSettlerAccounting({ ...query(), residentPopulation: value })).toMatchObject({ status: 'rejected' });
  });

  it('accepts immutable inputs and exact metadata JSON roundtrip, without active save coverage', () => {
    const input = query();
    const json: unknown = JSON.parse(JSON.stringify(input));
    expect(getSettlerAccounting(json)).toEqual(getSettlerAccounting(input));
    Object.freeze(input.allocations); Object.freeze(input.inFlight); Object.freeze(input);
    expect(getSettlerAccounting(input).status).toBe('ready');
  });
});