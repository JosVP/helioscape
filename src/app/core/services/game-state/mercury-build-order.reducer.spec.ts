import { describe, expect, it } from 'vitest';
import type { MercuryQueueEntry } from '@app/core/models';
import { advanceBuildQueue, shiftBuildQueue } from './mercury-state.reducer';
import { getMercuryBuildOrderId, moveMercuryBuildOrder, prepareMercuryBuildOrderCancellation }
  from './mercury-build-order.reducer';

const cost = { commonOre: 2, rareMetals: 1, polarVolatiles: 0 };
function entry(id: string, projectId?: string): MercuryQueueEntry {
  return { id, componentId: id, targetPlanet: 'mars', paidCost: cost, progressYears: 0,
    totalYears: 1, ...(projectId ? { projectId, projectKind: 'research_outpost' as const } : {}) };
}

describe('Mercury fabrication order movement', () => {
  it('keeps the active head fixed while moving waiting orders', () => {
    const queue = [entry('active'), entry('waiting-a'), entry('waiting-b')];
    expect(moveMercuryBuildOrder(queue, 'entry:waiting-a', 'down')?.map(item => item.id))
      .toEqual(['active', 'waiting-b', 'waiting-a']);
    expect(moveMercuryBuildOrder(queue, 'entry:active', 'down')).toBeNull();
    expect(moveMercuryBuildOrder(queue, 'entry:waiting-a', 'up')).toBeNull();
  });

  it('moves complete project packages together and preserves their internal order', () => {
    const queue = [entry('active'), entry('frame', 'project-1'), entry('support', 'project-1'),
      entry('independent')];
    const moved = moveMercuryBuildOrder(queue, 'project:project-1', 'down');
    expect(moved?.map(item => item.id)).toEqual(['active', 'independent', 'frame', 'support']);
    expect(moved?.slice(2).map(item => item.projectId)).toEqual(['project-1', 'project-1']);
  });

  it('rejects project movement when its saved entries are not contiguous', () => {
    const queue = [entry('active'), entry('frame', 'project-1'), entry('independent'),
      entry('support', 'project-1')];
    expect(getMercuryBuildOrderId(queue[1])).toBe('project:project-1');
    expect(moveMercuryBuildOrder(queue, 'project:project-1', 'down')).toBeNull();
  });

  it('cancels a complete unstarted normal order and refunds each captured package cost', () => {
    const first = { ...entry('normal-a'), orderId: 'normal-order' };
    const second = { ...entry('normal-b'), orderId: 'normal-order',
      paidCost: { commonOre: 3, rareMetals: 0, polarVolatiles: 4 } };
    const queue = [entry('active'), first, second, entry('standalone')];

    expect(prepareMercuryBuildOrderCancellation(queue, first.id)).toEqual({
      queue: [entry('active'), entry('standalone')],
      refund: { commonOre: 5, rareMetals: 1, polarVolatiles: 4 },
    });
  });

  it('keeps cancellation locked after the first package starts and leaves siblings queued', () => {
    let queue: MercuryQueueEntry[] = [{ ...entry('normal-a'), orderId: 'normal-order' },
      { ...entry('normal-b'), orderId: 'normal-order' }];
    for (let month = 0; month < 12; month += 1) queue = advanceBuildQueue(queue);
    expect(queue.every(item => item.orderStarted === true)).toBe(true);

    const remaining = shiftBuildQueue(queue).queue;
    expect(prepareMercuryBuildOrderCancellation(remaining, 'normal-b')).toBeNull();
  });

  it('rejects duplicate queue identities instead of refunding an ambiguous order', () => {
    const duplicate = { ...entry('normal-a'), orderId: 'normal-order' };
    expect(prepareMercuryBuildOrderCancellation([duplicate, duplicate], duplicate.id)).toBeNull();
  });
});
