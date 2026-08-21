import { DestroyRef, Injectable, Injector, computed, effect, inject, signal, untracked } from '@angular/core';
import type { Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type {
  CultureEvent,
  CultureEventChoice,
  CultureEventEntry,
  CultureEventHistoryEntry,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from './terraforming.service';
import { CultureEventTriggerService } from './culture-event-trigger.service';
import { resolveCultureEventPlanet } from './culture-event-context';
import { CultureEventTimers } from './culture-event-timers';
import {
  CULTURE_EVENT_INTERVAL_MS,
  INTERRUPTED_CULTURE_EVENT_INTERVAL_MS,
} from './culture-event-timing';

const EUROPA_WINDOW_DELAY_YEARS = 3;

/** Owns culture-event queue and card display lifecycle. */
@Injectable({ providedIn: 'root' })
export class CultureEventService {
  private readonly injector = inject(Injector);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly audio = inject(AudioService);
  private readonly eventBus = inject(EventBusService);
  private readonly debug = inject(DebugService);
  private readonly terraforming = inject(TerraformingService);
  private readonly triggers = inject(CultureEventTriggerService);
  private readonly timers = new CultureEventTimers(inject(DestroyRef));
  private readonly _currentEntry = signal<CultureEventEntry | null>(null);

  readonly currentEvent: Signal<CultureEvent | null> = computed(() => {
    const entry = this._currentEntry();
    return entry ? this.data.getCultureEvent(entry.eventId) ?? null : null;
  });
  readonly isDisplayingEvent: Signal<boolean> = computed(() => this._currentEntry() !== null);
  readonly notificationQueue: Signal<CultureEventEntry[]> = computed(() =>
    this.gameState.cultureEventQueue().filter((entry) => !this._isAutoShow(entry)));

  constructor() {
    this.triggers.connect((eventId, priority) => this.queueEvent(eventId, priority));
    effect(() => {
      const year = this.gameState.gameYear();
      const driver = this.gameState.mercuryBuildings().find(
        (building) => building.buildingId === 'mass_driver' && building.status === 'operational',
      );
      const venusUnlocked = this.gameState.planetUnlocks()['venus']?.status === 'unlocked';
      const decision = this.gameState.terraforming()['venus']?.venusOpeningDecision;
      const commissionedYear = driver?.commissionedYear ?? (this.debug.mercuryBaseAvailable()
        ? year - EUROPA_WINDOW_DELAY_YEARS
        : undefined);
      if (commissionedYear === undefined || !venusUnlocked || decision !== null && decision !== undefined ||
          year < commissionedYear + EUROPA_WINDOW_DELAY_YEARS) return;
      untracked(() => this.queueEvent('ce_venus_launch_window', true));
    });
  }

  queueEvent(eventId: string, priority = false): void {
    const definition = this.data.getCultureEvent(eventId);
    if (!definition) {
      console.warn(`[CultureEventService] queueEvent: unknown event id "${eventId}"`);
      return;
    }
    if (this._isAlreadyFired(eventId)) return;
    const year = untracked(() => this.gameState.gameYear());
    if (priority) {
      this.gameState.addPriorityEvent(eventId, year);
      const entry = untracked(() => this.gameState.cultureEventQueue()[0]);
      if (entry) this._displayEvent(entry);
      return;
    }
    this.gameState.addToEventQueue({ eventId, queuedAtYear: year, priority: false, wasInterrupted: false });
    if (this.isAutoShowDefinition(definition) && !this._currentEntry()) this._tryShowNext();
  }

  closeCurrentEvent(): void {
    const entry = this._currentEntry();
    if (!entry) return;
    this.gameState.removeEventFromQueue(entry.eventId);
    this._currentEntry.set(null);
    if (this.data.getCultureEvent(entry.eventId)?.pauseGame) this.resumeGame();
    if (['ce_venus_europa_impact', 'ce_venus_europa_impact_occurs', 'ce_europa_impact'].includes(entry.eventId)) {
      this.terraforming.unlockVenusCoolingAfterEuropaImpactReveal();
    }
    const delay = entry.wasInterrupted
      ? INTERRUPTED_CULTURE_EVENT_INTERVAL_MS
      : CULTURE_EVENT_INTERVAL_MS;
    this.timers.schedule('queue', () => this._tryShowNext(), delay);
  }

  applyChoice(choice: CultureEventChoice): void {
    if (choice.tag === 'naturalist') this.gameState.incrementNaturalist();
    if (choice.tag === 'architect') this.gameState.incrementArchitect();
    if (this.currentEvent()?.id === 'ce_venus_launch_window') {
      this.applyVenusLaunchChoice(choice.id);
      return;
    }
    for (const effect of choice.effects) {
      if (effect.type === 'set_venus_spin' && (effect.value === 'wild' || effect.value === 'europa_impact')) {
        this.gameState.setVenusOpeningDecision(effect.value);
      }
    }
    this.closeCurrentEvent();
  }

  resumeQueueAfterLoad(): void {
    this.timers.clear('resume');
    if (untracked(() => this.gameState.cultureEventQueue()).length === 0) return;
    this.timers.schedule('resume', () => this._tryShowNext(), CULTURE_EVENT_INTERVAL_MS);
  }

  showNextEvent(): void {
    this._tryShowNext();
  }

  showEvent(eventId: string): void {
    if (this._currentEntry()) return;
    const entry = this.gameState.cultureEventQueue().find((item) => item.eventId === eventId);
    if (entry) this._displayEvent(entry);
  }

  private _tryShowNext(): void {
    if (this._currentEntry()) return;
    const next = this.gameState.cultureEventQueue().find((entry) => this._isAutoShow(entry));
    if (next) this._displayEvent(next);
  }

  private _isAutoShow(entry: CultureEventEntry): boolean {
    const definition = this.data.getCultureEvent(entry.eventId);
    return definition !== undefined && (entry.priority || this.isAutoShowDefinition(definition));
  }

  private isAutoShowDefinition(definition: CultureEvent): boolean {
    return definition.presentation === 'modal' || definition.priority || definition.choices.length > 0;
  }

  private _displayEvent(entry: CultureEventEntry): void {
    const definition = this.data.getCultureEvent(entry.eventId);
    if (!definition) return;
    this._currentEntry.set(entry);
    if (definition.pauseGame) this.pauseGame();
    const history: CultureEventHistoryEntry = {
      eventId: entry.eventId,
      year: untracked(() => this.gameState.gameYear()),
      planetContext: resolveCultureEventPlanet(definition),
    };
    this.gameState.recordEventHistory(history);
    this.eventBus.cultureEventTriggered$.next(entry.eventId);
    if (this.audio.isInitialised()) this.audio.playSfx('culture_notification');
  }

  private _isAlreadyFired(eventId: string): boolean {
    return this.gameState.cultureEventHistory().some((entry) => entry.eventId === eventId) ||
      this.gameState.cultureEventQueue().some((entry) => entry.eventId === eventId);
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

  private applyVenusLaunchChoice(choiceId: string): void {
    this.clearVenusTimer();
    if (choiceId === 'ce_vlw_commit') this.terraforming.commitVenusOpeningDecision('europa_impact');
    if (choiceId === 'ce_vlw_pass') this.terraforming.commitVenusOpeningDecision('wild');
    this.closeCurrentEvent();
    while (this.gameState.cultureEventQueue().some((entry) => entry.eventId === 'ce_venus_launch_window')) {
      this.gameState.removeEventFromQueue('ce_venus_launch_window');
    }
  }

  private clearVenusTimer(): void {
    this.timers.clear('venus-window');
  }
}
