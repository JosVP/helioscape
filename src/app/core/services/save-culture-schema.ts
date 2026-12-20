import { array, boolean, number, oneOf, optional, planetId, shape, text } from './save-validation';
import type { SaveValidator } from './save-validation';
import type { CultureEventContext, CultureEventEntry, CultureEventHistoryEntry } from '@app/core/models';

const identity: SaveValidator = value => text(value) && (value as string).trim().length > 0;
const context: SaveValidator = value => shape({ kind: oneOf('global') })(value)
  || shape({ kind: oneOf('planet'), planetId })(value)
  || shape({ kind: oneOf('settlement'), planetId: oneOf('mars', 'venus', 'jupiter', 'saturn', 'uranus', 'neptune', 'europa', 'enceladus'),
    settlementId: identity, settlementName: identity })(value);

export const cultureQueue = array(shape({ eventId: identity, occurrenceId: identity, context,
  queuedAtYear: number, priority: boolean, wasInterrupted: boolean }));
export const cultureHistory = array(shape({ eventId: identity, occurrenceId: identity, context,
  year: number, resolved: boolean, acknowledgedYear: optional(number) }));

export function hasCoherentCultureOccurrences(queue: CultureEventEntry[], history: CultureEventHistoryEntry[]): boolean {
  const pending = new Map(queue.map(entry => [entry.occurrenceId, entry]));
  const recorded = new Map(history.map(entry => [entry.occurrenceId, entry]));
  if (pending.size !== queue.length || recorded.size !== history.length) return false;
  for (const [id, entry] of pending) {
    const displayed = recorded.get(id);
    if (displayed && (displayed.resolved || displayed.eventId !== entry.eventId
      || !sameContext(displayed.context, entry.context))) return false;
  }
  return history.every(entry => (entry.resolved || pending.has(entry.occurrenceId))
    && (entry.eventId === 'ce_europa_contamination_uncertain' && entry.resolved
      ? Number.isSafeInteger(entry.acknowledgedYear) && (entry.acknowledgedYear ?? -1) >= entry.year
      : entry.acknowledgedYear === undefined));
}

function sameContext(left: CultureEventContext, right: CultureEventContext): boolean {
  if (left.kind === 'global') return right.kind === 'global';
  if (left.kind === 'planet') return right.kind === 'planet' && left.planetId === right.planetId;
  return right.kind === 'settlement' && left.planetId === right.planetId
    && left.settlementId === right.settlementId && left.settlementName === right.settlementName;
}