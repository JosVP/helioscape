import { DestroyRef, Injectable, Injector, computed, effect, inject, signal, untracked } from '@angular/core';
import type { Signal } from '@angular/core';
import type { CultureEvent, CultureEventAction, CultureEventChoice, CultureEventEntry,
  CultureEventHistoryEntry, CultureEventRequest } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { CultureEventActions } from './culture-event-actions';
import { CultureEventTriggerService } from './culture-event-trigger.service';
import { isAutoShowCultureEvent, renderCultureOccurrence, resolveCultureEventContext } from './culture-event-context';
import { CultureEventTimers } from './culture-event-timers';
import { connectVenusCultureWindow } from './culture-venus-window';
import {
  CULTURE_EVENT_INTERVAL_MS,
  INTERRUPTED_CULTURE_EVENT_INTERVAL_MS,
} from './culture-event-timing';

/** Owns culture-event queue and card display lifecycle. */
@Injectable({ providedIn: 'root' })
export class CultureEventService {
  private readonly injector = inject(Injector);
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly data = inject(DataService);
  private readonly audio = inject(AudioService);
  private readonly eventBus = inject(EventBusService);
  private readonly debug = inject(DebugService);
  private readonly actions = inject(CultureEventActions);
  private readonly triggers = inject(CultureEventTriggerService);
  private readonly timers = new CultureEventTimers(inject(DestroyRef), () => this.resolveGameLoop(), () => this.gameState.timelineRevision());
  private readonly _currentEntry = signal<CultureEventEntry | null>(null);
  private revision = this.gameState.timelineRevision();
  private queueRevision: number | null = null;
  private displayGeneration = 0;
  readonly currentOccurrence = this._currentEntry.asReadonly();
  readonly currentAction = computed<CultureEventAction | null>(() => {
    const entry = this._currentEntry();
    const timelineRevision = this.gameState.timelineRevision();
    return entry && timelineRevision === this.revision ? { occurrenceId: entry.occurrenceId, timelineRevision } : null;
  });

  readonly currentEvent: Signal<CultureEvent | null> = computed(() => {
    const entry = this._currentEntry();
    const definition = entry ? this.data.getCultureEvent(entry.eventId) : undefined;
    if (!entry || !definition) return null;
    const rendered = renderCultureOccurrence(definition, entry.context,
      this.actions.getTextVariables(definition, entry.context));
    return { ...rendered, choices: rendered.choices.filter(choice =>
      this.actions.canApply(rendered, choice, entry.context)) };
  });
  readonly isDisplayingEvent: Signal<boolean> = computed(() => this._currentEntry() !== null);
  readonly notificationQueue: Signal<CultureEventEntry[]> = computed(() =>
    this.gameState.cultureEventQueue().filter((entry) => !this._isAutoShow(entry)));

  constructor() {
    this.triggers.connect(request => this.queueOccurrence(request));
    effect(() => {
      this.gameState.timelineRevision();
      untracked(() => this.reconcileTimeline());
    });
    effect(() => {
      const revision = this.gameState.timelineRevision();
      this.gameState.cultureEventQueue();
      untracked(() => {
        if (this.queueRevision !== revision) { this.queueRevision = revision; return; }
        if (!this.timers.has('queue') && !this.timers.has('resume')) this._tryShowNext();
      });
    });
    connectVenusCultureWindow(this.gameState, this.debug, (eventId, priority) => this.queueEvent(eventId, priority));
  }

  queueEvent(eventId: string, priority = false): void {
    const definition = this.data.getCultureEvent(eventId);
    if (definition) this.queueOccurrence({ eventId, occurrenceId: eventId, context: resolveCultureEventContext(definition), priority });
  }

  queueOccurrence(request: CultureEventRequest): void {
    this.reconcileTimeline();
    const definition = this.data.getCultureEvent(request.eventId);
    if (!definition || this.gameState.cultureEventHistory().some(item => item.occurrenceId === request.occurrenceId)) return;
    if (this.gameState.cultureEventQueue().some(item => item.occurrenceId === request.occurrenceId)) {
      if (!this._currentEntry()) this._tryShowNext();
      return;
    }
    const year = untracked(() => this.gameState.gameYear());
    if (request.priority && request.occurrenceId === request.eventId && request.context.kind === 'global') {
      this.gameState.addPriorityEvent(request.eventId, year, this._currentEntry()?.occurrenceId ?? null);
      const entry = untracked(() => this.gameState.cultureEventQueue()[0]);
      if (entry) this._displayEvent(entry);
      return;
    }
    const entry: CultureEventEntry = { ...request, context: { ...request.context }, queuedAtYear: year,
      priority: request.priority ?? false, wasInterrupted: false };
    if (entry.priority) this.gameState.addToEventQueue(entry, this._currentEntry()?.occurrenceId ?? null);
    else this.gameState.addToEventQueue(entry);
    if (entry.priority) { this._displayEvent(entry); return; }
    if (isAutoShowCultureEvent(definition) && !this._currentEntry()) this._tryShowNext();
  }

  closeCurrentEvent(expected: CultureEventAction): void { this.resolveAction(expected); }
  private resolveAction(expected: CultureEventAction, choice?: CultureEventChoice): void {
    const eventBeforeSync = this.currentEvent();
    const mayDismissPausedNotice = !choice && eventBeforeSync && !eventBeforeSync.pauseGame &&
      eventBeforeSync.choices.length === 0 &&
      this.resolveGameLoop()?.isPauseReasonActive?.('phase-choice');
    const mayResolvePropulsionFailure = eventBeforeSync?.id === 'ce_terminator_propulsion_failure' &&
      this.resolveGameLoop()?.isPauseReasonActive?.('phase-choice');
    if (!this.commandBoundary.synchronize() && !mayDismissPausedNotice && !mayResolvePropulsionFailure) return;
    this.reconcileTimeline();
    const entry = this._currentEntry();
    const event = this.currentEvent();
    const revision = expected.timelineRevision;
    const generation = this.displayGeneration;
    if (!entry || !event || revision !== this.gameState.timelineRevision() || entry.occurrenceId !== expected.occurrenceId) return;
    const authored = choice ? event.choices.find(item => item.id === choice.id) : undefined;
    if (choice && !authored) return;
    if (authored && !this.actions.canApply(event, authored, entry.context)) return;
    if (!this.gameState.completeCultureEvent(entry.occurrenceId)) return;
    if (revision !== this.gameState.timelineRevision() || this._currentEntry() !== entry) return;
    this._currentEntry.set(null);
    const isCurrent = (): boolean => revision === this.gameState.timelineRevision() &&
      this.displayGeneration === generation && this._currentEntry() === null;
    if (event.pauseGame) this.resumeGame();
    if (!isCurrent()) { this.reconcileTimeline(); return; }
    if (authored) this.actions.apply(event, authored,
      entry.context.kind === 'global' ? '' : entry.context.planetId, isCurrent, entry.context);
    if (!isCurrent()) { this.reconcileTimeline(); return; }
    this.actions.reveal(entry.eventId);
    if (!isCurrent()) { this.reconcileTimeline(); return; }
    const delay = entry.wasInterrupted
      ? INTERRUPTED_CULTURE_EVENT_INTERVAL_MS
      : CULTURE_EVENT_INTERVAL_MS;
    this.timers.schedule('queue', () => this._tryShowNext(), delay);
  }

  applyChoice(choice: CultureEventChoice, expected: CultureEventAction): void { this.resolveAction(expected, choice); }

  resumeQueueAfterLoad(): void {
    this.reconcileTimeline();
    this.timers.clear('resume');
    if (untracked(() => this.gameState.cultureEventQueue()).length === 0) return;
    this.timers.schedule('resume', () => this._tryShowNext(), CULTURE_EVENT_INTERVAL_MS);
  }

  showNextEvent(): void { this._tryShowNext(); }

  showEvent(occurrenceId: string): void {
    this.reconcileTimeline();
    if (this._currentEntry()) return;
    const entry = this.gameState.cultureEventQueue().find((item) => item.occurrenceId === occurrenceId);
    if (entry) this._displayEvent(entry);
  }

  private _tryShowNext(): void {
    this.reconcileTimeline();
    if (this._currentEntry()) return;
    const next = this.gameState.cultureEventQueue().find((entry) => this._isAutoShow(entry));
    if (next) this._displayEvent(next);
  }

  private _isAutoShow(entry: CultureEventEntry): boolean {
    const definition = this.data.getCultureEvent(entry.eventId);
    return definition !== undefined && (entry.priority || isAutoShowCultureEvent(definition));
  }

  private _displayEvent(entry: CultureEventEntry): void {
    const definition = this.data.getCultureEvent(entry.eventId);
    if (!definition) return;
    this.displayGeneration++;
    const revision = this.gameState.timelineRevision();
    const isCurrent = (): boolean => revision === this.gameState.timelineRevision() && this._currentEntry() === entry;
    this._currentEntry.set(entry);
    if (definition.pauseGame) this.pauseGame();
    else this.resumeGame();
    if (!isCurrent()) return;
    const history: CultureEventHistoryEntry = {
      eventId: entry.eventId,
      occurrenceId: entry.occurrenceId,
      context: entry.context,
      year: untracked(() => this.gameState.gameYear()),
      resolved: false,
    };
    this.gameState.recordEventHistory(history);
    if (!isCurrent()) return;
    this.eventBus.cultureEventTriggered$.next(entry.eventId);
    if (isCurrent() && this.audio.isInitialised() && isCurrent()) this.audio.playSfx('culture_notification');
  }

  private pauseGame(): void {
    const loop = this.resolveGameLoop();
    if (!loop) return;
    loop.pauseFor ? loop.pauseFor('culture-event') : loop.pause();
  }

  private resumeGame(): void {
    const loop = this.resolveGameLoop();
    if (!loop) return;
    loop.resumeFor ? loop.resumeFor('culture-event') : loop.resume();
  }

  private resolveGameLoop(): GameLoopService | null {
    try { return this.injector.get(GameLoopService); } catch { return null; }
  }

  private reconcileTimeline(): void {
    const revision = this.gameState.timelineRevision();
    if (this.revision === revision) return;
    this.revision = revision;
    this.timers.clearAll();
    this._currentEntry.set(null);
    this.resumeGame();
  }
}
