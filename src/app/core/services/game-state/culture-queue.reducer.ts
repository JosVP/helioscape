import type { CultureEventEntry, CultureEventHistoryEntry } from '@app/core/models';

export interface ShiftedQueue {
  queue: CultureEventEntry[];
  shifted?: CultureEventEntry;
}

export function addPriorityCultureEvent(queue: CultureEventEntry[], entry: CultureEventEntry,
  displacedOccurrenceId: string | null): CultureEventEntry[] {
  if (queue.some((item) => item.occurrenceId === entry.occurrenceId)) return queue;
  const priority = { ...entry, context: { ...entry.context }, priority: true };
  return [priority, ...queue.map(item => item.occurrenceId === displacedOccurrenceId
    ? { ...item, wasInterrupted: true } : item)];
}

export function shiftCultureEvent(queue: CultureEventEntry[]): ShiftedQueue {
  if (queue.length === 0) return { queue };
  const [shifted, ...rest] = queue;
  return { queue: rest, shifted };
}

export function removeCultureEvent(queue: CultureEventEntry[], occurrenceId: string): CultureEventEntry[] {
  const index = queue.findIndex((entry) => entry.occurrenceId === occurrenceId);
  return index === -1 ? queue : [...queue.slice(0, index), ...queue.slice(index + 1)];
}

export function enqueueCultureOccurrence(queue: CultureEventEntry[], history: CultureEventHistoryEntry[],
  entry: CultureEventEntry, displacedOccurrenceId: string | null = null): CultureEventEntry[] {
  if ([...queue, ...history].some(item => item.occurrenceId === entry.occurrenceId)) return queue;
  const copy = { ...entry, context: { ...entry.context } };
  return copy.priority ? addPriorityCultureEvent(queue, copy, displacedOccurrenceId) : [...queue, copy];
}
