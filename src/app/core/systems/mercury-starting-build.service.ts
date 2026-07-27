import { Injectable, computed, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';

@Injectable({ providedIn: 'root' })
export class MercuryStartingBuildService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly debug = inject(DebugService);

  readonly steps = computed(() => this.data.getMercuryStartingBuildSequence());
  readonly totalSteps = computed(() => this.steps().length);

  readonly isActive = computed(() => {
    if (this.debug.disableMercurySetup()) return false;
    const step = this.gameState.mercuryStartingBuildStep();
    return step > 0 && !this.gameState.mercuryStartingBuildComplete();
  });

  readonly currentStepDef = computed(() => {
    if (this.debug.disableMercurySetup()) return null;
    const step = this.gameState.mercuryStartingBuildStep();
    if (step <= 0) return null;
    return this.steps()[step - 1] ?? null;
  });

  beginFlow(): void {
    if (this.debug.disableMercurySetup()) return;
    if (this.gameState.mercuryStartingBuildComplete()) return;
    if (this.gameState.mercuryStartingBuildStep() > 0) return;
    if (this.totalSteps() === 0) return;
    this.gameState.setMercuryStartingBuildStep(1);
  }

  advanceStep(): void {
    const current = this.gameState.mercuryStartingBuildStep();
    const total = this.totalSteps();
    if (current <= 0 || total === 0) return;

    if (current >= total) {
      this.completeFlow();
      return;
    }

    this.gameState.setMercuryStartingBuildStep(current + 1);
  }

  private completeFlow(): void {
    this.gameState.completeMercuryStartingBuild();
    this.eventBus.cultureEventRequested$.next({
      eventId: 'mercury_first_days',
      priority: true,
    });
  }
}
