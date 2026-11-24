import { describe, expect, it } from 'vitest';
import { getSettlerTransitTiming, prepareFusionCommit } from './colonization-settler-transit-timing';
import { settlerDraft, settlerFlight } from './colonization-settler-test-fixtures';
import { getSettlerAccounting } from './colonization-settler-accounting';

describe('unfunded explicit transit timing proposals', () => {
  it.each(['chemical', 'fusion'] as const)('retains supplied positive %s duration and fractional dates', propulsionMode => {
    expect(getSettlerTransitTiming({ launchedYear: 2100.25, durationYears: 0.5, propulsionMode }))
      .toEqual({ status: 'ready', proposal: { launchedYear: 2100.25, durationYears: 0.5,
        arrivalYear: 2100.75, propulsionMode } });
    expect(getSettlerTransitTiming({ launchedYear: 0, durationYears: 7, propulsionMode }))
      .toMatchObject({ status: 'ready', proposal: { arrivalYear: 7 } });
  });

  it('fusion requires explicit commit, never an unlock flag or a window wait', () => {
    expect(prepareFusionCommit({ commitYear: 2101, duration: 3 }))
      .toEqual({ status: 'ready', proposal: { launchedYear: 2101, durationYears: 3, arrivalYear: 2104, propulsionMode: 'fusion' } });
    for (const input of [{ unlocked: true, duration: 3 }, { commitYear: 2101, duration: 3, unlocked: true },
      { duration: 3 }, { commitYear: undefined, duration: 3 }, { commitYear: 2101, duration: 3, canDispatch: true }]) {
      expect(prepareFusionCommit(input).status).toBe('rejected');
    }
  });

  it('missing/null duration gates; supplied undefined invalid; zero not instant arrival approval', () => {
    for (const propulsionMode of ['chemical', 'fusion']) {
      for (const query of [{ launchedYear: 1, propulsionMode }, { launchedYear: 1, propulsionMode, durationYears: null }]) {
        expect(getSettlerTransitTiming(query)).toEqual({ status: 'approval_required', reason: 'transit_duration_tuning' });
      }
      expect(getSettlerTransitTiming({ launchedYear: 1, propulsionMode, durationYears: 0 }))
        .toEqual({ status: 'approval_required', reason: 'instantaneous_transport' });
      expect(getSettlerTransitTiming({ launchedYear: 1, propulsionMode, durationYears: undefined }).status).toBe('rejected');
    }
    expect(prepareFusionCommit({ commitYear: 1 })).toEqual({ status: 'approval_required', reason: 'transit_duration_tuning' });
    expect(prepareFusionCommit({ commitYear: 1, duration: null })).toEqual({ status: 'approval_required', reason: 'transit_duration_tuning' });
    expect(prepareFusionCommit({ commitYear: 1, duration: 0 })).toEqual({ status: 'approval_required', reason: 'instantaneous_transport' });
    expect(prepareFusionCommit({ commitYear: 1, duration: undefined }).status).toBe('rejected');
  });

  it('rejects unsafe sums and absorbed positive duration; no integer arrival rounding', () => {
    expect(prepareFusionCommit({ commitYear: Number.MAX_SAFE_INTEGER, duration: 1 }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
    expect(prepareFusionCommit({ commitYear: 2100, duration: Number.MIN_VALUE }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
    expect(prepareFusionCommit({ commitYear: Number.MIN_VALUE, duration: 2100 }))
      .toEqual({ status: 'rejected', reason: 'unsupported_precision' });
    for (const duration of [-1, Infinity, NaN, '1', Number.MAX_SAFE_INTEGER + 1]) {
      expect(prepareFusionCommit({ commitYear: 1, duration }).status).toBe('rejected');
    }
  });

  it('never edits drafts, hypothetical flights or Earth pool; all proposals stay frozen/unpaid', () => {
    const query = { unallocatedOnEarth: 5, allocations: [settlerDraft()], inFlight: [settlerFlight()], residentPopulation: 19 };
    const original = structuredClone(query);
    const accounting = getSettlerAccounting(query);
    const result = prepareFusionCommit({ commitYear: 2101, duration: 0.5 });
    expect(query).toEqual(original);
    expect(getSettlerAccounting(query)).toEqual(accounting);
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status !== 'ready') throw new Error('Expected proposal');
    expect(Object.isFrozen(result.proposal)).toBe(true);
    expect(result.proposal).not.toHaveProperty('canDispatch');
    expect(result.proposal).not.toHaveProperty('paid');
  });

  it('rejects foreign keys/prototypes, arrays, hidden and getter fields without invoking accessors', () => {
    let reads = 0;
    const query = { launchedYear: 1, durationYears: 1, propulsionMode: 'chemical' };
    for (const bad of [[], Object.create(query), { ...query, propulsionMode: 'warp' }, { ...query, paid: true },
      Object.defineProperty({ ...query }, 'durationYears', { enumerable: false, value: 1 }),
      Object.defineProperty({ ...query }, 'launchedYear', { enumerable: true, get: () => { reads++; return 1; } }),
      { ...query, [Symbol('x')]: 1 }]) expect(getSettlerTransitTiming(bad).status).toBe('rejected');
    expect(prepareFusionCommit(Object.defineProperty({ commitYear: 1 }, 'duration', {
      enumerable: true, get: () => { reads++; return 1; } })).status).toBe('rejected');
    expect(reads).toBe(0);
  });
});