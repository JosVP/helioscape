import type { CultureEventEntry, CultureEventHistoryEntry } from '@app/core/models';
import { globalCultureEventRequest } from '@app/core/models';
import { ColonizationStateFacade } from './colonization-state.facade';
import { enqueueCultureOccurrence, removeCultureEvent, shiftCultureEvent } from './culture-queue.reducer';

/** Root-owned durable queue mutations; no bus subscriber required to retain occurrences. */
export abstract class CultureStateFacade extends ColonizationStateFacade {
  addToEventQueue(entry: CultureEventEntry, displacedOccurrenceId: string | null = null): void {
    this._cultureEventQueue.update(queue => enqueueCultureOccurrence(queue, this._cultureEventHistory(), entry, displacedOccurrenceId));
  }

  addPriorityEvent(eventId: string, queuedAtYear: number, displacedOccurrenceId: string | null): void {
    this.addToEventQueue({ ...globalCultureEventRequest(eventId, true), queuedAtYear, priority: true, wasInterrupted: false }, displacedOccurrenceId);
  }

  shiftEventQueue(): CultureEventEntry | undefined {
    const result = shiftCultureEvent(this._cultureEventQueue());
    this._cultureEventQueue.set(result.queue);
    return result.shifted;
  }

  removeEventFromQueue(occurrenceId: string): void {
    this._cultureEventQueue.update(queue => removeCultureEvent(queue, occurrenceId));
  }

  recordEventHistory(entry: CultureEventHistoryEntry): void {
    this._cultureEventHistory.update(history => history.some(item => item.occurrenceId === entry.occurrenceId)
      ? history : [...history, { ...entry, context: { ...entry.context } }]);
  }

  /** Consumes once before choice effects/feedback, retaining the original occurrence context. */
  completeCultureEvent(occurrenceId: string): boolean {
    const entry = this._cultureEventQueue().find(item => item.occurrenceId === occurrenceId);
    if (!entry || this._cultureEventHistory().some(item => item.occurrenceId === occurrenceId && item.resolved)) return false;
    this.recordEventHistory({ eventId: entry.eventId, occurrenceId, context: entry.context, year: this._gameYear(), resolved: false });
    this._cultureEventHistory.update(history => history.map(item => item.occurrenceId === occurrenceId ? { ...item, resolved: true } : item));
    this.removeEventFromQueue(occurrenceId);
    return true;
  }

  /** Current prototype history + its celebrations commit synchronously before bus feedback. */
  recordColonizationWithCulture(state: Parameters<CultureStateFacade['setColonizationState']>[0],
    entries: readonly CultureEventEntry[]): void {
    let queue = this._cultureEventQueue();
    for (const entry of entries) queue = enqueueCultureOccurrence(queue, this._cultureEventHistory(), entry);
    this.setColonizationState(state);
    this._cultureEventQueue.set(queue);
  }
}