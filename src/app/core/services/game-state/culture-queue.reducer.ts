import type { CultureEventEntry } from '@app/core/models';

export interface ShiftedQueue {
  queue: CultureEventEntry[];
  shifted?: CultureEventEntry;
}

export function addPriorityCultureEvent(queue: CultureEventEntry[], eventId: string,
  year: number): CultureEventEntry[] {
  if (queue.some((entry) => entry.eventId === eventId)) return queue;
  const priority: CultureEventEntry = {
    eventId, queuedAtYear: year, priority: true, wasInterrupted: false,
  };
  if (queue.length === 0) return [priority];
  const [current, ...rest] = queue;
  return [priority, { ...current, wasInterrupted: true }, ...rest];
}

export function shiftCultureEvent(queue: CultureEventEntry[]): ShiftedQueue {
  if (queue.length === 0) return { queue };
  const [shifted, ...rest] = queue;
  return { queue: rest, shifted };
}

export function removeCultureEvent(queue: CultureEventEntry[], eventId: string): CultureEventEntry[] {
  const index = queue.findIndex((entry) => entry.eventId === eventId);
  return index === -1 ? queue : [...queue.slice(0, index), ...queue.slice(index + 1)];
}
