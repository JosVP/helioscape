import type { MercuryQueueEntry, ResourceStore } from '@app/core/models';

export interface MercuryBuildOrderGroup {
  readonly id: string;
  readonly entries: readonly MercuryQueueEntry[];
}

export function getMercuryBuildOrderId(entry: MercuryQueueEntry): string {
  if (entry.orderId !== undefined) return `order:${entry.orderId}`;
  return entry.projectId ? `project:${entry.projectId}` : `entry:${entry.id}`;
}

export function getMercuryBuildOrderGroups(queue: readonly MercuryQueueEntry[]): MercuryBuildOrderGroup[] {
  const groups: { id: string; entries: MercuryQueueEntry[] }[] = [];
  const closed = new Set<string>();
  const entryIds = new Set<string>();
  for (const entry of queue) {
    if (entryIds.has(entry.id)) return [];
    entryIds.add(entry.id);
    if (entry.orderStarted !== undefined && entry.orderId === undefined) return [];
    if (entry.orderId !== undefined && (!entry.orderId.trim() || entry.projectId !== undefined
      || entry.projectKind !== undefined || (entry.progressYears > 0 && entry.orderStarted !== true))) return [];
    const id = getMercuryBuildOrderId(entry);
    const last = groups.at(-1);
    if (last?.id === id) {
      if (entry.orderId !== undefined
        && (last.entries[0]?.orderStarted === true) !== (entry.orderStarted === true)) return [];
      last.entries.push(entry);
    } else {
      if (closed.has(id)) return [];
      if (last) closed.add(last.id);
      groups.push({ id, entries: [entry] });
    }
  }
  return groups;
}

export interface MercuryBuildOrderCancellation {
  readonly queue: MercuryQueueEntry[];
  readonly refund: ResourceStore;
}

export function prepareMercuryBuildOrderCancellation(
  queue: readonly MercuryQueueEntry[],
  entryId: string,
): MercuryBuildOrderCancellation | null {
  const entry = queue.find(item => item.id === entryId);
  if (!entry || entry.projectId !== undefined || entry.projectKind !== undefined || entry.orderStarted) return null;
  const groups = getMercuryBuildOrderGroups(queue);
  const group = groups.find(item => item.id === getMercuryBuildOrderId(entry));
  if (!group || group.entries.some(item => item.progressYears !== 0 || item.orderStarted
    || item.projectId !== undefined || item.projectKind !== undefined || !isWholeCost(item.paidCost))) return null;
  const refund = group.entries.reduce((total, item) => ({
    commonOre: total.commonOre + item.paidCost.commonOre,
    rareMetals: total.rareMetals + item.paidCost.rareMetals,
    polarVolatiles: total.polarVolatiles + item.paidCost.polarVolatiles,
  }), { commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  if (!isWholeCost(refund)) return null;
  const cancelledIds = new Set(group.entries.map(item => item.id));
  return { queue: queue.filter(item => !cancelledIds.has(item.id)), refund };
}

export function canCancelMercuryBuildOrder(queue: readonly MercuryQueueEntry[], entryId: string): boolean {
  return prepareMercuryBuildOrderCancellation(queue, entryId) !== null;
}

export function moveMercuryBuildOrder(
  queue: readonly MercuryQueueEntry[],
  orderId: string,
  direction: 'up' | 'down',
): MercuryQueueEntry[] | null {
  const groups = getMercuryBuildOrderGroups(queue);
  const index = groups.findIndex(group => group.id === orderId);
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 1 || target < 1 || target >= groups.length) return null;
  [groups[index], groups[target]] = [groups[target], groups[index]];
  return groups.flatMap(group => group.entries);
}

function isWholeCost(value: Readonly<ResourceStore>): boolean {
  return [value.commonOre, value.rareMetals, value.polarVolatiles]
    .every(amount => Number.isSafeInteger(amount) && amount >= 0);
}
