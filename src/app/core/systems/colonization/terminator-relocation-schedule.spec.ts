import { describe, expect, it } from 'vitest';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import { getTerminatorRelocationDue } from './terminator-relocation-schedule';
import type { TerminatorRelocationAllocation, TerminatorRelocationSchedule } from './terminator-relocation-schedule';

const target = (settlementId: string): PreparedSettlerTarget =>
  ({ kind: 'existing_settlement', planetId: 'venus', settlementId });

describe('provisional Terminator relocation schedule', () => {
  const initial: TerminatorRelocationSchedule = { startedYear: 2100, allocations: [
    { target: target('one'), residents: 10, arrived: 0 },
    { target: target('two'), residents: 5, arrived: 0 },
  ] };

  it('spreads arrivals over three years and retains each whole resident', () => {
    expect(getTerminatorRelocationDue(initial, 2100)).toEqual({
      status: 'ready', due: [], remaining: 15, completeAfterArrival: false,
    });
    expect(getTerminatorRelocationDue(initial, 2101)).toEqual({
      status: 'ready', due: [{ target: target('one'), residents: 3 },
        { target: target('two'), residents: 1 }],
      remaining: 15, completeAfterArrival: false,
    });
    expect(getTerminatorRelocationDue(initial, 2103)).toEqual({
      status: 'ready', due: [{ target: target('one'), residents: 10 },
        { target: target('two'), residents: 5 }],
      remaining: 15, completeAfterArrival: true,
    });
  });

  it('produces the same totals for stepped and coalesced catch-up and replay', () => {
    let allocations = initial.allocations;
    for (const year of [2101, 2102, 2103]) {
      const result = getTerminatorRelocationDue({ ...initial, allocations }, year);
      expect(result.status).toBe('ready');
      if (result.status !== 'ready') throw new Error('Invalid schedule');
      allocations = allocations.map(item => ({ ...item, arrived: item.arrived +
        (result.due.find(due => due.target.settlementId === item.target.settlementId)?.residents ?? 0) }));
      const replay = getTerminatorRelocationDue({ ...initial, allocations }, year);
      expect(replay.status === 'ready' && replay.due).toEqual([]);
    }
    const coalesced = getTerminatorRelocationDue(initial, 2103);
    expect(coalesced.status).toBe('ready');
    if (coalesced.status !== 'ready') throw new Error('Invalid schedule');
    expect(allocations.map(item => item.arrived)).toEqual(coalesced.due.map(item => item.residents));
    expect(getTerminatorRelocationDue({ ...initial, allocations }, 2104)).toMatchObject({
      remaining: 0, completeAfterArrival: true,
    });
  });

  it('retains overdue residents until actually delivered', () => {
    const allocations: TerminatorRelocationAllocation[] = [{ target: target('one'), residents: 10, arrived: 2 }];
    expect(getTerminatorRelocationDue({ ...initial, allocations }, 2103)).toMatchObject({
      due: [{ residents: 8 }], remaining: 8, completeAfterArrival: true,
    });
  });

  it('accepts Venus founding targets without implying permission to found them', () => {
    const allocations: TerminatorRelocationAllocation[] = [
      { target: { kind: 'ordinary_founding', planetId: 'venus', projectId: 'land-project',
        settlementId: 'land', settlementName: 'Land', regionId: 'region',
        environment: 'surface', primaryFocus: 'city', investmentPresetId: 'basic' }, residents: 2, arrived: 0 },
      { target: { kind: 'cloud_project', planetId: 'venus', projectId: 'cloud-project',
        settlementId: 'cloud', name: 'Cloud', siteId: 'site', primaryFocus: 'city',
        investmentPresetId: 'basic' }, residents: 3, arrived: 0 },
    ];
    expect(getTerminatorRelocationDue({ ...initial, allocations }, 2103)).toMatchObject({
      status: 'ready', remaining: 5, completeAfterArrival: true,
    });
  });

  it('rejects invalid counts, repeated targets, wrong worlds and impossible receipts', () => {
    const invalid = [
      [{ target: target('one'), residents: 1, arrived: 2 }],
      [{ target: target('one'), residents: 3, arrived: 2 }],
      [{ target: target('one'), residents: 1, arrived: 0 },
        { target: target('one'), residents: 1, arrived: 0 }],
      [{ target: { kind: 'existing_settlement' as const, planetId: 'mars' as const,
        settlementId: 'mars' }, residents: 1, arrived: 0 }],
      [{ target: target('one'), residents: Number.MAX_SAFE_INTEGER, arrived: 0 },
        { target: target('two'), residents: 1, arrived: 0 }],
    ];
    for (const allocations of invalid) {
      expect(getTerminatorRelocationDue({ ...initial, allocations }, 2101)).toEqual({ status: 'rejected' });
    }
    expect(getTerminatorRelocationDue(initial, 2099)).toEqual({ status: 'rejected' });
    expect(getTerminatorRelocationDue({ ...initial, startedYear: Number.MAX_SAFE_INTEGER },
      Number.MAX_SAFE_INTEGER)).toEqual({ status: 'rejected' });
  });

  it('keeps safe-integer proportional calculations exact', () => {
    const result = getTerminatorRelocationDue({ startedYear: 1, allocations: [
      { target: target('one'), residents: Number.MAX_SAFE_INTEGER, arrived: 0 },
    ] }, 3);
    expect(result).toMatchObject({ status: 'ready', due: [{ residents: 6004799503160660 }] });
  });
});
