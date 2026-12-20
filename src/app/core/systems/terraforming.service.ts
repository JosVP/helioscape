import { Injectable, inject } from '@angular/core';
import type { JovianExportSourceId, PhysicalConditionTargets, ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { TerraformingActionService } from './terraforming/terraforming-action.service';
import { TerraformingLookupService } from './terraforming/terraforming-lookup.service';
import { TerraformingPhaseEventService } from './terraforming/terraforming-phase-event.service';
import { TerraformingProgressionService } from './terraforming/terraforming-progression.service';
import { TerraformingTransitService } from './terraforming/terraforming-transit.service';
import { TerraformingVenusService } from './terraforming/terraforming-venus.service';
import { TerraformingYearService } from './terraforming/terraforming-year.service';
import { TerraformingDebugTimingService } from './terraforming/terraforming-debug-timing.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';

@Injectable({ providedIn: 'root' })
export class TerraformingService {
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly actions = inject(TerraformingActionService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly events = inject(TerraformingPhaseEventService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly transit = inject(TerraformingTransitService);
  private readonly venus = inject(TerraformingVenusService);
  private readonly yearProcessor = inject(TerraformingYearService);
  private readonly debugTiming = inject(TerraformingDebugTimingService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);

  constructor() {
    this.coordinator.registerYearProcessor({
      id: 'terraforming',
      order: SimulationYearOrder.Terraforming,
      processYear: (year) => this.processYear(year),
    });
  }

  applyChoice(planetId: string, phaseIdOrChoiceId: string, choiceId?: string,
    processingYear?: number): void {
    if (!this.commandBoundary.synchronize()) return;
    this.actions.applyChoice(planetId, phaseIdOrChoiceId, choiceId,
      processingYear ?? this.gameState.gameYear());
    this.debugTiming.synchronize();
  }

  addBoost(planetId: string, phaseId: string, boostId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    this.actions.addBoost(planetId, phaseId, boostId);
  }

  buildAlwaysAvailable(planetId: string, optionId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    this.actions.buildAlwaysAvailable(planetId, optionId);
  }

  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    if (!this.commandBoundary.synchronize()) return;
    this.venus.commitVenusOpeningDecision(decision);
  }

  commitMoonImpact(source: JovianExportSourceId): void {
    if (!this.commandBoundary.synchronize()) return;
    this.venus.commitMoonImpact(source);
  }
  getMoonImpactCost(source: JovianExportSourceId): ResourceStore | null {
    return this.venus.getMoonImpactCost(source);
  }
  getMoonImpactBlockers(source: JovianExportSourceId): string[] {
    return this.venus.getMoonImpactBlockers(source);
  }

  getEuropaImpactBlockers(): string[] {
    return this.venus.getEuropaImpactBlockers();
  }
  getEuropaImpactCost(): ResourceStore | null {
    return this.venus.getEuropaImpactCost();
  }

  getEuropaImpactCommitmentBlockers(): string[] {
    return this.venus.getEuropaImpactCommitmentBlockers();
  }

  getVenusOpeningBlockers(): string[] {
    return this.venus.getVenusOpeningBlockers();
  }

  setSliderValue(planetId: string, sliderId: string, value: number): void {
    if (!this.commandBoundary.synchronize()) return;
    this.gameState.setTerraformingSlider(planetId, sliderId, value);
  }

  resolvePhaseEvent(planetId: string, responseId: string): void {
    // This is the response that releases a phase-choice pause; do not drain past it.
    this.events.resolvePhaseEvent(planetId, responseId);
  }

  expirePhaseEvent(planetId: string): void {
    // Expiry is also a valid resolution path while the phase-choice pause is active.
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
    if (!this.commandBoundary.synchronize()) return;
    this.actions.queueChoiceInfrastructure(planetId, choiceId);
  }

  getOptionBlockers(planetId: string, optionId: string): string[] {
    return this.actions.getOptionBlockers(planetId, optionId);
  }

  unlockVenusCoolingAfterEuropaImpactReveal(): void {
    if (!this.commandBoundary.synchronize()) return;
    this.venus.unlockVenusCoolingAfterEuropaImpactReveal();
  }

  orderDysonShadeAllocation(planetId: string, panelCount: number): void {
    if (!this.commandBoundary.synchronize()) return;
    this.transit.orderDysonShadeAllocation(planetId, panelCount);
  }

  orderAsteroidWater(planetId: string, units: number): void {
    if (!this.commandBoundary.synchronize()) return;
    this.transit.orderAsteroidWater(planetId, units);
  }
  asteroidWaterRemainingCapacity(planetId: string): number {
    return this.transit.asteroidWaterRemainingCapacity(planetId);
  }
  processYear(year: number): void {
    this.yearProcessor.processYear(year);
  }
}
