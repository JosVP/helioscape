import { globalCultureEventRequest } from '@app/core/models/culture-event.model';
import { Injectable, inject } from '@angular/core';
import type {
  PhysicalConditionTargets,
  PlanetTerraformingState,
  TerraformingPhase,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { clamp } from '@app/shared/utils/math.utils';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingLookupService } from './terraforming-lookup.service';

export const TERRAFORMED_PLANETS: TerraformingPlanetId[] = ['mars', 'venus'];

@Injectable({ providedIn: 'root' })
export class TerraformingProgressionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly environment = inject(TerraformingEnvironmentService);

  getPhaseProgress(planetId: string, year: number): number {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf || tf.effectivePhaseDuration <= 0) return 0;
    const phaseData = this.lookup.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData || !this.lookup.isPhaseActive(tf, phaseData)) return 0;
    if (phaseData.choices.some(choice => choice.asteroidWaterConfig)) {
      const water = tf.controlledWater;
      return water ? clamp((tf.waterLevelKm3 - water.initialVolumeKm3) / water.targetVolumeKm3, 0, 1) : 0;
    }
    return clamp((year - tf.phaseStartYear) / tf.effectivePhaseDuration, 0, 1);
  }

  getConditions(planetId: string, _year: number): PhysicalConditionTargets | null {
    return this.environment.getConditions(planetId);
  }

  computeEffectiveDuration(phase: TerraformingPhase, tf: PlanetTerraformingState): number {
    const base = (phase.baseDurationYears.min + phase.baseDurationYears.max) / 2;
    let choiceModifier = 1;
    for (const choiceId of tf.activeChoiceIds) {
      const choice = phase.choices.find((item) => item.id === choiceId);
      if (choice) choiceModifier *= choice.durationModifier;
    }
    let boostReduction = 0;
    for (const boostId of tf.activeBoostIds) {
      const boost = phase.boosts.find((item) => item.id === boostId && item.applicablePhaseIds.includes(phase.id));
      if (boost) boostReduction += boost.durationAccelerationYears;
    }
    let europaPenalty = 0;
    if (phase.planetId === 'venus' && phase.id === 'venus_phase_1_cooling'
      && tf.venusOpeningDecision === 'europa_impact') {
      const source = this.gameState.europaImpactMission().moonId;
      const config = this.data.getTerraformingPlanet('venus').openingDecision?.choices
        .find(choice => choice.europaImpactConfig?.moonId === source)?.europaImpactConfig;
      if (!config || !Number.isFinite(config.coolingExtensionYears) || config.coolingExtensionYears < 0) {
        throw new Error(`Missing or invalid ${source} impact cooling extension`);
      }
      europaPenalty = config.coolingExtensionYears;
    }
    return Math.max(1, base * choiceModifier - boostReduction + europaPenalty);
  }

  recalcEffectiveDuration(planetId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const phaseData = tf ? this.lookup.getPhaseData(planetId, tf.currentPhaseId) : null;
    if (!tf || !phaseData) return;
    this.gameState.updateTerraformingEffectiveDuration(planetId, this.computeEffectiveDuration(phaseData, tf));
  }

  ensurePlanetStateSeeded(year: number): void {
    const terraforming = this.gameState.terraforming();
    for (const planetId of TERRAFORMED_PLANETS) {
      if (terraforming[planetId] || !this.gameState.isPlanetUnlocked(planetId)) continue;
      const planetData = this.data.getTerraformingPlanet(planetId);
      const phases = planetData.phases.slice().sort((a, b) => a.order - b.order);
      const firstPhase = planetId === 'venus' ? (planetData.openingDecision ?? phases[0]) : phases[0];
      if (!firstPhase) continue;

      this.gameState.initPlanetTerraforming(planetId, {
        planetId,
        currentPhaseId: firstPhase.id,
        phaseStartYear: year,
        effectivePhaseDuration: (firstPhase.baseDurationYears.min + firstPhase.baseDurationYears.max) / 2,
        activeChoiceIds: [],
        activeBoostIds: [],
        activeAlwaysAvailableIds: [],
        venusOpeningDecision: null,
        sliderValues: {},
        pendingPhaseEvent: null,
        firedPhaseEventIds: [],
        crossPlanetFlagsSet: [],
        completedPhaseIds: [],
        completedPhaseYears: {},
        stateFlags: {},
        dysonShadeInTransit: [],
        asteroidDeliveries: [],
        actionDeliveries: [],
        waterLevelKm3: 0,
        controlledWater: null,
        phaseStartConditions: this.environment.getConditions(planetId) ?? undefined,
      });
    }
  }

  advancePhase(planetId: string, year: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const completedPhaseId = tf.currentPhaseId;
    const isNewCompletion = !tf.completedPhaseIds.includes(completedPhaseId);
    if (isNewCompletion) {
      this.gameState.markTerraformingPhaseComplete(planetId, completedPhaseId, year);
      this.gameState.advanceTerraformingPhase(planetId);
    }

    const updatedTf = this.gameState.terraforming()[planetId];
    if (!updatedTf) return;

    const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    const flags = this.lookup.collectAllCrossPlanetFlags();
    const nextPhase = planetData.phases
      .slice()
      .sort((a, b) => a.order - b.order)
      .find((phase) =>
        !updatedTf.completedPhaseIds.includes(phase.id) &&
        phase.prerequisitePhaseIds.every((id) => updatedTf.completedPhaseIds.includes(id)) &&
        (!(phase.prerequisiteAnyPhaseIds?.length) ||
          phase.prerequisiteAnyPhaseIds.some((id) => updatedTf.completedPhaseIds.includes(id))) &&
        !(phase.prerequisiteCrossFlags?.some((flag) => !flags.has(flag))) &&
        (!phase.pathVariant ||
          (phase.pathVariant === 'wild_venus' && updatedTf.venusOpeningDecision === 'wild') ||
          (phase.pathVariant === 'europa_impact' && updatedTf.venusOpeningDecision === 'europa_impact')));

    const completedPhase = planetData.phases.find((phase) => phase.id === completedPhaseId);
    if (completedPhase && isNewCompletion) {
      this.eventBus.terraformingPhaseCompleted$.next({ planetId, phase: completedPhase.order });
    }
    if (isNewCompletion && completedPhase?.completionCultureEventId &&
        this.data.getCultureEvent(completedPhase.completionCultureEventId)) {
      this.eventBus.cultureEventRequested$.next(globalCultureEventRequest(completedPhase.completionCultureEventId));
    }
    if (!nextPhase) return;

    this.gameState.setTerraformingPhase(
      planetId,
      nextPhase.id,
      year,
      this.computeEffectiveDuration(nextPhase, updatedTf),
      this.environment.getConditions(planetId) ?? undefined,
    );
    this.eventBus.terraformingPhaseChanged$.next({ planetId, phase: nextPhase.order });
  }
}
