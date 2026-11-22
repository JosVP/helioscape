import { Injectable, effect, inject, untracked } from '@angular/core';
import type { PhysicalConditionTargets, PlanetVisualParams } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingActionService } from './terraforming/terraforming-action.service';
import { TerraformingActionTransitService } from './terraforming/terraforming-action-transit.service';
import { TerraformingEnvironmentService } from './terraforming/terraforming-environment.service';
import { TerraformingLookupService } from './terraforming/terraforming-lookup.service';
import { TerraformingJovianExportService } from './terraforming/terraforming-jovian-export.service';
import { TerraformingPhaseEventService } from './terraforming/terraforming-phase-event.service';
import { TerraformingProgressionService, TERRAFORMED_PLANETS } from './terraforming/terraforming-progression.service';
import { TerraformingTransitService } from './terraforming/terraforming-transit.service';
import { TerraformingVenusService } from './terraforming/terraforming-venus.service';
import { TerraformingVisualService } from './terraforming/terraforming-visual.service';
import { TerraformingDebugTimingService } from './terraforming/terraforming-debug-timing.service';

@Injectable({ providedIn: 'root' })
export class TerraformingService {
  private readonly gameState = inject(GameStateService);
  private readonly actions = inject(TerraformingActionService);
  private readonly actionTransit = inject(TerraformingActionTransitService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly jovianExports = inject(TerraformingJovianExportService);
  private readonly events = inject(TerraformingPhaseEventService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly transit = inject(TerraformingTransitService);
  private readonly venus = inject(TerraformingVenusService);
  private readonly visuals = inject(TerraformingVisualService);
  private readonly debugTiming = inject(TerraformingDebugTimingService);

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }

  applyChoice(planetId: string, phaseIdOrChoiceId: string, choiceId?: string): void {
    this.actions.applyChoice(planetId, phaseIdOrChoiceId, choiceId);
    this.debugTiming.synchronize();
  }

  addBoost(planetId: string, phaseId: string, boostId: string): void {
    this.actions.addBoost(planetId, phaseId, boostId);
  }

  buildAlwaysAvailable(planetId: string, optionId: string): void {
    this.actions.buildAlwaysAvailable(planetId, optionId);
  }

  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    this.venus.commitVenusOpeningDecision(decision);
  }

  getEuropaImpactBlockers(): string[] {
    return this.venus.getEuropaImpactBlockers();
  }

  getEuropaImpactCommitmentBlockers(): string[] {
    return this.venus.getEuropaImpactCommitmentBlockers();
  }

  getVenusOpeningBlockers(): string[] {
    return this.venus.getVenusOpeningBlockers();
  }

  setSliderValue(planetId: string, sliderId: string, value: number): void {
    this.gameState.setTerraformingSlider(planetId, sliderId, value);
  }

  resolvePhaseEvent(planetId: string, responseId: string): void {
    this.events.resolvePhaseEvent(planetId, responseId);
  }

  expirePhaseEvent(planetId: string): void {
    this.events.expirePhaseEvent(planetId);
  }

  getPhaseProgress(planetId: string, year: number): number {
    return this.progression.getPhaseProgress(planetId, year);
  }

  isCurrentPhaseActive(planetId: string): boolean {
    const tf = this.gameState.terraforming()[planetId];
    const phaseData = tf ? this.lookup.getPhaseData(planetId, tf.currentPhaseId) : null;
    return !!(tf && phaseData && this.lookup.isPhaseActive(tf, phaseData));
  }

  getConditions(planetId: string, year: number): PhysicalConditionTargets | null {
    return this.progression.getConditions(planetId, year);
  }

  canAffordBoost(planetId: string, phaseId: string, boostId: string): boolean {
    return this.actions.canAffordBoost(planetId, phaseId, boostId);
  }

  canAffordAlwaysAvailable(planetId: string, optionId: string): boolean {
    return this.actions.canAffordAlwaysAvailable(planetId, optionId);
  }

  canAffordChoice(planetId: string, choiceId: string): boolean {
    return this.actions.canAffordChoice(planetId, choiceId);
  }

  getChoiceBlockers(planetId: string, choiceId: string): string[] {
    return this.actions.getChoiceBlockers(planetId, choiceId);
  }

  queueChoiceInfrastructure(planetId: string, choiceId: string): void {
    this.actions.queueChoiceInfrastructure(planetId, choiceId);
  }

  getOptionBlockers(planetId: string, optionId: string): string[] {
    return this.actions.getOptionBlockers(planetId, optionId);
  }

  unlockVenusCoolingAfterEuropaImpactReveal(): void {
    this.venus.unlockVenusCoolingAfterEuropaImpactReveal();
  }

  orderDysonShadeAllocation(planetId: string, panelCount: number): void {
    this.transit.orderDysonShadeAllocation(planetId, panelCount);
  }

  orderAsteroidWater(planetId: string, units: number): void {
    this.transit.orderAsteroidWater(planetId, units);
  }

  asteroidWaterRemainingCapacity(planetId: string): number {
    return this.transit.asteroidWaterRemainingCapacity(planetId);
  }

  private processYear(year: number): void {
    this.progression.ensurePlanetStateSeeded(year);
    this.jovianExports.processYear(year);

    for (const planetId of TERRAFORMED_PLANETS) {
      this.actionTransit.process(planetId, year);
    }

    for (const planetId of TERRAFORMED_PLANETS) {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf || !this.gameState.isPlanetUnlocked(planetId)) continue;
      if (planetId === 'venus' && tf.venusOpeningDecision === null) continue;

      const phaseData = this.lookup.getPhaseData(planetId, tf.currentPhaseId);
      if (!phaseData) continue;
      const phaseActive = this.lookup.isPhaseActive(tf, phaseData);

      if (!phaseActive && tf.pendingPhaseEvent) {
        this.gameState.setPendingPhaseEvent(planetId, null);
      }
      if (phaseActive) {
        this.environment.applyPhase(planetId, phaseData, tf, year);
        this.events.applyPendingDeadlineIfNeeded(planetId, year);
        if (phaseData.type !== 'bio_hook' && !this.debugTiming.usesRealTime(planetId, phaseData, tf) &&
            this.progression.getPhaseProgress(planetId, year) >= 1) {
          this.progression.advancePhase(planetId, year);
          continue;
        }
      }

      const updatedTf = this.gameState.terraforming()[planetId];
      if (phaseActive && updatedTf && !updatedTf.pendingPhaseEvent) {
        this.events.rollPhaseEvent(planetId, year, this.progression.getPhaseProgress(planetId, year));
      }

      const params: Partial<PlanetVisualParams> | null = this.visuals.compute(planetId, year);
      if (params) {
        this.gameState.updatePlanetVisualParams(planetId, params);
      }
    }

    for (const planetId of TERRAFORMED_PLANETS) {
      this.transit.processInTransitOrders(planetId, year);
    }
    this.venus.checkCrossPlanetFlows(year);
  }
}
