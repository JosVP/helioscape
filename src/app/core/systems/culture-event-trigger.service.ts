import { DestroyRef, Injectable, Injector, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { CultureEvent, CultureEventRequest, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { CULTURE_EVENT_INTERVAL_MS } from './culture-event-timing';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { CultureEventTimers } from './culture-event-timers';
import { resolveCultureEventContext } from './culture-event-context';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';

const EUROPA_WARNING_YEARS_OUT = 15;
type QueueEvent = (request: CultureEventRequest) => void;

/** Converts game-state and event-bus changes into culture-event queue requests. */
@Injectable({ providedIn: 'root' })
export class CultureEventTriggerService {
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly gameState = inject(GameStateService);
  private readonly destroyRef = inject(DestroyRef);
  private queueEvent: QueueEvent | null = null;
  private readonly injector = inject(Injector);
  private readonly delayed = new Set<string>();
  private readonly coordinator = inject(SimulationYearCoordinatorService);
  private readonly timers = new CultureEventTimers(this.destroyRef, () => this.injector.get(GameLoopService, null),
    () => this.gameState.timelineRevision());
  private revision = this.gameState.timelineRevision();

  constructor() {
    this.coordinator.registerYearProcessor({
      id: 'culture-event-triggers',
      order: SimulationYearOrder.CultureEvents,
      processYear: (year) => this.processYear(year),
    });
    effect(() => {
      const coverage = this.gameState.dysonCoveragePercent();
      untracked(() => this.queueMatches((event) =>
        event.trigger.type === 'dyson_percent_reached' && coverage >= event.trigger.percent));
    });
    this.connectEventBus();
    effect(() => {
      this.gameState.timelineRevision();
      untracked(() => this.reconcileTimeline());
    });
  }

  processYear(year: number): void {
    const revision = this.gameState.timelineRevision();
    this.queueMatches((event) => event.trigger.type === 'year_reached' && event.trigger.year === year);
    if (revision === this.gameState.timelineRevision()) this.checkEuropaWarning(year);
  }

  connect(queueEvent: QueueEvent): void {
    this.queueEvent = queueEvent;
  }

  private connectEventBus(): void {
    this.eventBus.cultureEventRequested$.pipe(takeUntilDestroyed())
      .subscribe(request => { this.reconcileTimeline(); this.queueEvent?.(request); });
    this.eventBus.techUnlocked$.pipe(takeUntilDestroyed())
      .subscribe(({ nodeId }) => this.queueMatches((event) =>
        event.trigger.type === 'tech_completed' && event.trigger.techId === nodeId,
      this.gameState.completedResearchYears()[nodeId]));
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

  private queueMatches(matches: (event: CultureEvent) => boolean, queuedAtYear?: number): void {
    this.reconcileTimeline();
    const revision = this.gameState.timelineRevision();
    const events = this.data.getAllCultureEvents().filter((event) => matches(event) && !this.isAlreadyFired(event.id));
    for (const event of events) {
      if (revision !== this.gameState.timelineRevision()) break;
      this.queueMatch(event, queuedAtYear);
    }
  }

  private queueMatch(event: CultureEvent, queuedAtYear?: number): void {
    this.reconcileTimeline();
    if (event.triggerDelay !== 'queue_interval') {
      this.emit(event.id, event.priority, queuedAtYear);
      return;
    }
    if (this.delayed.has(event.id)) return;
    this.delayed.add(event.id);
    this.timers.schedule(event.id, () => {
      this.delayed.delete(event.id);
      if (!this.isAlreadyFired(event.id)) this.emit(event.id, event.priority, queuedAtYear);
    }, CULTURE_EVENT_INTERVAL_MS);
  }

  private checkEuropaWarning(year: number): void {
    const europa = this.gameState.europaState();
    if (!europa.missionAuthorised || europa.impacted || this.gameState.europaImpactMission().moonId !== 'europa') return;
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
    return this.gameState.cultureEventHistory().some((entry) => entry.occurrenceId === eventId) ||
      this.gameState.cultureEventQueue().some((entry) => entry.occurrenceId === eventId);
  }

  private emit(eventId: string, priority = false, queuedAtYear?: number): void {
    this.reconcileTimeline();
    const definition = this.data.getCultureEvent(eventId);
    if (definition) this.queueEvent?.({ eventId, occurrenceId: eventId,
      context: resolveCultureEventContext(definition), priority, ...(queuedAtYear === undefined ? {} : { queuedAtYear }) });
  }

  private reconcileTimeline(): void {
    const revision = this.gameState.timelineRevision();
    if (revision === this.revision) return;
    this.revision = revision;
    this.timers.clearAll();
    this.delayed.clear();
  }
}
