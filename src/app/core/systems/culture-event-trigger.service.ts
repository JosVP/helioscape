import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { CultureEvent, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { CULTURE_EVENT_INTERVAL_MS } from './culture-event-timing';

const EUROPA_WARNING_YEARS_OUT = 15;
type QueueEvent = (eventId: string, priority?: boolean) => void;

/** Converts game-state and event-bus changes into culture-event queue requests. */
@Injectable({ providedIn: 'root' })
export class CultureEventTriggerService {
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly gameState = inject(GameStateService);
  private readonly destroyRef = inject(DestroyRef);
  private queueEvent: QueueEvent | null = null;
  private readonly delayedEventTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => {
        this.queueMatches((event) => event.trigger.type === 'year_reached' && event.trigger.year === year);
        this.checkEuropaWarning(year);
      });
    });
    effect(() => {
      const coverage = this.gameState.dysonCoveragePercent();
      untracked(() => this.queueMatches((event) =>
        event.trigger.type === 'dyson_percent_reached' && coverage >= event.trigger.percent));
    });
    this.connectEventBus();
    this.destroyRef.onDestroy(() => {
      this.delayedEventTimers.forEach((timer) => clearTimeout(timer));
      this.delayedEventTimers.clear();
    });
  }

  connect(queueEvent: QueueEvent): void {
    this.queueEvent = queueEvent;
  }

  private connectEventBus(): void {
    this.eventBus.cultureEventRequested$.pipe(takeUntilDestroyed())
      .subscribe(({ eventId, priority }) => this.emit(eventId, priority ?? false));
    this.eventBus.techUnlocked$.pipe(takeUntilDestroyed())
      .subscribe(({ nodeId }) => this.queueMatches((event) =>
        event.trigger.type === 'tech_completed' && event.trigger.techId === nodeId));
    this.eventBus.milestoneReached$.pipe(takeUntilDestroyed())
      .subscribe((milestoneId) => this.queueMatches((event) =>
        event.trigger.type === 'milestone_reached' && event.trigger.milestoneId === milestoneId));
    this.eventBus.terraformingChoiceApplied$.pipe(takeUntilDestroyed())
      .subscribe(({ planetId, choiceId }) => this.queueMatches((event) =>
        event.trigger.type === 'terraforming_choice_applied' &&
        event.trigger.planet === planetId &&
        (event.trigger.choiceId === choiceId || event.trigger.choiceIds?.includes(choiceId) === true)));
    this.eventBus.bioPhaseCompleted$.pipe(takeUntilDestroyed())
      .subscribe(({ planetId, phaseId }) => this.queueMatches((event) =>
        event.trigger.type === 'bio_phase_complete' &&
        event.trigger.planet === planetId && event.trigger.phase === phaseId));
    this.eventBus.bioPhaseCollapsed$.pipe(takeUntilDestroyed())
      .subscribe(({ planetId }) => this.queueMatches((event) =>
        event.trigger.type === 'bio_phase_collapsed' && event.trigger.planet === planetId));
    this.eventBus.terraformingPhaseCompleted$.pipe(takeUntilDestroyed())
      .subscribe(({ planetId, phase }) => {
        if (this.hasCanonicalCompletionEvent(planetId, phase)) return;
        this.queueMatches((event) => event.trigger.type === 'terraforming_phase_complete' &&
          event.trigger.planet === planetId && event.trigger.phase === phase);
      });
  }

  private queueMatches(matches: (event: CultureEvent) => boolean): void {
    this.data.getAllCultureEvents()
      .filter((event) => matches(event) && !this.isAlreadyFired(event.id))
      .forEach((event) => this.queueMatch(event));
  }

  private queueMatch(event: CultureEvent): void {
    if (event.triggerDelay !== 'queue_interval') {
      this.emit(event.id, event.priority);
      return;
    }
    if (this.delayedEventTimers.has(event.id)) return;
    const timer = setTimeout(() => {
      this.delayedEventTimers.delete(event.id);
      if (!this.isAlreadyFired(event.id)) this.emit(event.id, event.priority);
    }, CULTURE_EVENT_INTERVAL_MS);
    this.delayedEventTimers.set(event.id, timer);
  }

  private checkEuropaWarning(year: number): void {
    const europa = this.gameState.europaState();
    if (!europa.missionAuthorised || europa.impacted) return;
    const yearsToImpact = europa.impactYear - year;
    if (yearsToImpact <= EUROPA_WARNING_YEARS_OUT &&
        yearsToImpact > EUROPA_WARNING_YEARS_OUT - 1 &&
        !this.isAlreadyFired('ce_europa_warning')) {
      this.emit('ce_europa_warning', false);
    }
  }

  private hasCanonicalCompletionEvent(planetId: string, phaseOrder: number): boolean {
    try {
      const planet = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      const phases = planet.openingDecision ? [planet.openingDecision, ...planet.phases] : planet.phases;
      return phases
        .some((phase) => phase.order === phaseOrder && !!phase.completionCultureEventId);
    } catch {
      return false;
    }
  }

  private isAlreadyFired(eventId: string): boolean {
    return this.gameState.cultureEventHistory().some((entry) => entry.eventId === eventId) ||
      this.gameState.cultureEventQueue().some((entry) => entry.eventId === eventId);
  }

  private emit(eventId: string, priority = false): void {
    this.queueEvent?.(eventId, priority);
  }
}
