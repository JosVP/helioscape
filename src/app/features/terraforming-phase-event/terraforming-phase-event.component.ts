import { TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import type { EventResponseOption, PendingPhaseEvent, TerraformingPhaseEvent, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettingsService } from '@app/core/services/settings.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { formatTerraformingCost } from './terraforming-phase-event.presenter';

@Component({
  selector: 'app-terraforming-phase-event',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TitleCasePipe],
  templateUrl: './terraforming-phase-event.component.html',
  styleUrl: './terraforming-phase-event.component.scss',
})
export class TerraformingPhaseEventComponent implements OnDestroy {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly gameLoop = inject(GameLoopService);
  private readonly settings = inject(SettingsService);
  private readonly currentYear = this.gameState.gameYear;
  private _lockTimeoutId: ReturnType<typeof setTimeout> | null = null;

  readonly isLocked = computed(() => this.gameState.interactionLocked());
  readonly confirmLocked = signal(true);
  readonly submitted = signal(false);
  private readonly pendingEvents = computed(() =>
    Object.values(this.gameState.terraforming())
      .map((state) => state.pendingPhaseEvent)
      .filter((event): event is PendingPhaseEvent => event !== null)
      .sort((a, b) => a.deadlineYear - b.deadlineYear),
  );
  readonly activeEvent = computed(() => this.pendingEvents()[0] ?? null);
  readonly pendingCount = computed(() => this.pendingEvents().length);
  readonly activePlanetId = computed(() => {
    const event = this.activeEvent();
    if (!event) return null;
    const entry = Object.entries(this.gameState.terraforming()).find(
      ([, state]) => state.pendingPhaseEvent?.eventId === event.eventId,
    );
    return entry?.[0] ?? null;
  });
  readonly activeEventData = computed((): TerraformingPhaseEvent | null => {
    const event = this.activeEvent();
    const planetId = this.activePlanetId();
    if (!event || !planetId) return null;
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      const phases = [...(planetData.openingDecision ? [planetData.openingDecision] : []), ...planetData.phases];
      return phases.flatMap((phase) => phase.events).find((candidate) => candidate.id === event.eventId) ?? null;
    } catch {
      return null;
    }
  });
  readonly deadlineFraction = computed(() => {
    const event = this.activeEvent();
    if (!event) return 0;
    const total = event.deadlineYear - event.firedYear;
    if (total <= 0) return 0;
    return Math.max(0, Math.min(1, (event.deadlineYear - this.currentYear()) / total));
  });
  readonly yearsRemaining = computed(() => {
    const event = this.activeEvent();
    return event ? Math.max(0, event.deadlineYear - this.currentYear()) : 0;
  });
  readonly signLabel = computed(() => this.activeEventData()?.sign === 'positive' ? 'Opportunity' : 'Complication');

  constructor() {
    effect(() => {
      this.el.nativeElement.style.setProperty('--deadline-fill', `${this.deadlineFraction() * 100}%`);
    });
    effect(() => {
      const event = this.activeEvent();
      untracked(() => this.handleActiveEventChange(event));
    });
    effect(() => {
      const remaining = this.yearsRemaining();
      const active = this.activeEvent();
      untracked(() => {
        if (active !== null && remaining <= 0 && !this.submitted()) this.expireActiveEvent();
      });
    });
  }

  ngOnDestroy(): void {
    this.clearLockTimeout();
    this.gameState.setInteractionLocked(false);
    this.gameLoop.resumeFor('phase-choice');
  }

  isOptionAvailable(option: EventResponseOption): boolean {
    const event = this.activeEvent();
    if (!event) return false;
    if (option.availableForFirstYears === undefined) return true;
    return this.currentYear() <= event.firedYear + option.availableForFirstYears;
  }

  selectResponse(responseId: string): void {
    if (this.gameState.interactionLocked() || this.submitted()) return;
    const planetId = this.activePlanetId();
    if (!planetId) return;
    this.terraformingService.resolvePhaseEvent(planetId, responseId);
    if (this.gameState.terraforming()[planetId]?.pendingPhaseEvent?.resolvedResponseId !== responseId) return;
    this.submitted.set(true);
    this.gameLoop.resumeFor('phase-choice');
  }

  formatCost(cost: Parameters<typeof formatTerraformingCost>[0]): string {
    return formatTerraformingCost(cost ? { ...cost, ...this.gameState.quoteMercuryPayment(cost) } : cost);
  }

  private handleActiveEventChange(event: PendingPhaseEvent | null): void {
    if (event === null) {
      this.clearLockTimeout();
      this.gameState.setInteractionLocked(false);
      this.gameLoop.resumeFor('phase-choice');
      return;
    }
    this.clearLockTimeout();
    this.gameState.setInteractionLocked(true);
    this.confirmLocked.set(true);
    this._lockTimeoutId = setTimeout(() => {
      this.gameState.setInteractionLocked(false);
      this.confirmLocked.set(false);
      this._lockTimeoutId = null;
    }, 1000);
    this.submitted.set(false);
    if (this.settings.pauseOnSubPhaseChoice()) this.gameLoop.pauseFor('phase-choice');
  }

  private expireActiveEvent(): void {
    const planetId = this.activePlanetId();
    if (!planetId) return;
    this.terraformingService.expirePhaseEvent(planetId);
    this.gameLoop.resumeFor('phase-choice');
  }

  private clearLockTimeout(): void {
    if (this._lockTimeoutId === null) return;
    clearTimeout(this._lockTimeoutId);
    this._lockTimeoutId = null;
  }
}
