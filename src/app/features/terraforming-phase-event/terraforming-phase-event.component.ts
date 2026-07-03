import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import type {
  EventResponseOption,
  TerraformingPhaseEvent,
  TerraformingPlanetId,
} from '@app/core/models';
import type { PendingPhaseEvent } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import type { TerraformingCost } from '@app/core/models';

@Component({
  selector: 'app-terraforming-phase-event',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TitleCasePipe],
  templateUrl: './terraforming-phase-event.component.html',
  styleUrl: './terraforming-phase-event.component.scss',
})
export class TerraformingPhaseEventComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);
  private readonly el = inject(ElementRef<HTMLElement>);

  readonly isLocked = computed(() => this.gameState.interactionLocked());

  // ---------------------------------------------------------------------------
  // Pending-event queue — sorted ascending by deadline
  // ---------------------------------------------------------------------------

  private readonly pendingEvents = computed(() =>
    Object.values(this.gameState.terraforming())
      .map((t) => t.pendingPhaseEvent)
      .filter((e): e is PendingPhaseEvent => e !== null)
      .sort((a, b) => a.deadlineYear - b.deadlineYear),
  );

  readonly activeEvent = computed(() => this.pendingEvents()[0] ?? null);

  readonly pendingCount = computed(() => this.pendingEvents().length);

  // ---------------------------------------------------------------------------
  // Planet that owns the active event
  // ---------------------------------------------------------------------------

  readonly activePlanetId = computed(() => {
    const e = this.activeEvent();
    if (!e) return null;
    const entry = Object.entries(this.gameState.terraforming()).find(
      ([, t]) => t.pendingPhaseEvent?.eventId === e.eventId,
    );
    return entry?.[0] ?? null;
  });

  // ---------------------------------------------------------------------------
  // Event data lookup
  // ---------------------------------------------------------------------------

  readonly activeEventData = computed((): TerraformingPhaseEvent | null => {
    const e = this.activeEvent();
    const planetId = this.activePlanetId();
    if (!e || !planetId) return null;

    let planetData;
    try {
      planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    } catch {
      return null;
    }

    const allPhases = [
      ...(planetData.openingDecision ? [planetData.openingDecision] : []),
      ...planetData.phases,
    ];

    for (const phase of allPhases) {
      const found = phase.events.find((ev) => ev.id === e.eventId);
      if (found) return found;
    }
    return null;
  });

  // ---------------------------------------------------------------------------
  // Countdown
  // ---------------------------------------------------------------------------

  private readonly currentYear = this.gameState.gameYear;

  readonly deadlineFraction = computed(() => {
    const e = this.activeEvent();
    if (!e) return 0;
    const total = e.deadlineYear - e.firedYear;
    if (total <= 0) return 0;
    const remaining = e.deadlineYear - this.currentYear();
    return Math.max(0, Math.min(1, remaining / total));
  });

  readonly yearsRemaining = computed(() => {
    const e = this.activeEvent();
    if (!e) return 0;
    return Math.max(0, e.deadlineYear - this.currentYear());
  });

  readonly signLabel = computed(() => {
    const sign = this.activeEventData()?.sign;
    return sign === 'positive' ? 'Opportunity' : 'Complication';
  });

  constructor() {
    // Push deadline fill fraction into CSS so the bar uses transition: width 1s linear
    effect(() => {
      const pct = this.deadlineFraction() * 100;
      this.el.nativeElement.style.setProperty('--deadline-fill', `${pct}%`);
    });
  }

  // ---------------------------------------------------------------------------
  // Per-option availability (progressive grey-out)
  // ---------------------------------------------------------------------------

  isOptionAvailable(option: EventResponseOption): boolean {
    const e = this.activeEvent();
    if (!e) return false;
    if (option.availableForFirstYears === undefined) return true;
    return this.currentYear() <= e.firedYear + option.availableForFirstYears;
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  selectResponse(responseId: string): void {
    if (this.gameState.interactionLocked()) return;
    const planetId = this.activePlanetId();
    if (!planetId) return;
    this.terraformingService.resolvePhaseEvent(planetId, responseId);
  }

  // ---------------------------------------------------------------------------
  // Formatting helpers
  // ---------------------------------------------------------------------------

  formatCost(cost: TerraformingCost): string {
    const parts: string[] = [];
    if (cost.commonOre) parts.push(`${cost.commonOre} ore`);
    if (cost.rareMetals) parts.push(`${cost.rareMetals} metals`);
    if (cost.polarVolatiles) parts.push(`${cost.polarVolatiles} volatiles`);
    if (cost.dysonPercent) parts.push(`${cost.dysonPercent}% Dyson`);
    if (cost.mercuryComponents) parts.push(`${cost.mercuryComponents} components`);
    return parts.join(' + ') || 'Free';
  }
}
