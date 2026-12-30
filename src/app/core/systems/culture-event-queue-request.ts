import type { CultureEventEntry, CultureEventRequest } from '@app/core/models';
import type { GameStateService } from '@app/core/services/game-state.service';
import type { DataService } from '@app/core/services/data.service';
import { isAutoShowCultureEvent } from './culture-event-context';

interface CultureQueueDisplay {
  readonly currentEntry: CultureEventEntry | null;
  readonly showNext: () => void;
  readonly display: (entry: CultureEventEntry) => void;
}

export function queueRequestedCultureOccurrence(request: CultureEventRequest, state: GameStateService,
  data: DataService, hooks: CultureQueueDisplay): void {
  const definition = data.getCultureEvent(request.eventId);
  if (!definition || state.cultureEventHistory().some(item => item.occurrenceId === request.occurrenceId)) return;
  if (state.cultureEventQueue().some(item => item.occurrenceId === request.occurrenceId)) {
    if (!hooks.currentEntry) hooks.showNext();
    return;
  }
  const entry = prepareCultureEventEntry(request, state);
  if (entry.priority && request.occurrenceId === request.eventId && request.context.kind === 'global') {
    state.addPriorityEvent(request.eventId, entry.queuedAtYear, hooks.currentEntry?.occurrenceId ?? null);
    const first = state.cultureEventQueue()[0];
    if (first) hooks.display(first);
    return;
  }
  if (entry.priority) state.addToEventQueue(entry, hooks.currentEntry?.occurrenceId ?? null);
  else state.addToEventQueue(entry);
  if (entry.priority) hooks.display(entry);
  else if (isAutoShowCultureEvent(definition) && !hooks.currentEntry) hooks.showNext();
}

export function prepareCultureEventEntry(request: CultureEventRequest, state: GameStateService): CultureEventEntry {
  const year = request.queuedAtYear ?? state.gameYear();
  if (!Number.isSafeInteger(year) || year <= 0 || year > state.gameYear()) {
    throw new Error(`Invalid culture occurrence year for "${request.occurrenceId}"`);
  }
  return { eventId: request.eventId, occurrenceId: request.occurrenceId, context: { ...request.context },
    queuedAtYear: year, priority: request.priority ?? false, wasInterrupted: false };
}
