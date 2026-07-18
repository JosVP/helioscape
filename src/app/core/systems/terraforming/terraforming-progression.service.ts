import { Injectable, inject } from '@angular/core';
import type {
  PhysicalConditionTargets,
  PlanetTerraformingState,
  PlanetVisualParams,
  TerraformingPhase,
  TerraformingPlanetId,
  VisualTargetSet,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { clamp, lerp, lerpColor } from '@app/shared/utils/math.utils';
import { TerraformingLookupService } from './terraforming-lookup.service';

export const TERRAFORMED_PLANETS: TerraformingPlanetId[] = ['mars', 'venus'];

@Injectable({ providedIn: 'root' })
export class TerraformingProgressionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly lookup = inject(TerraformingLookupService);

  getPhaseProgress(planetId: string, year: number): number {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf || tf.effectivePhaseDuration <= 0) return 0;
    const phaseData = this.lookup.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData || !this.lookup.isPhaseActive(tf, phaseData)) return 0;
    return clamp((year - tf.phaseStartYear) / tf.effectivePhaseDuration, 0, 1);
  }

  getConditions(planetId: string, year: number): PhysicalConditionTargets | null {
    const tf = this.gameState.terraforming()[planetId];
    const phaseData = tf ? this.lookup.getPhaseData(planetId, tf.currentPhaseId) : null;
    if (!tf || !phaseData) return null;

    const variant = this.lookup.resolveVariant(tf);
    const currentTargets = phaseData.conditionTargets[variant] ?? phaseData.conditionTargets['default'];
    if (!currentTargets) return null;

    const previousTargets = this.lookup.getPreviousConditionTargets(planetId, phaseData, variant);
    const progress = this.getPhaseProgress(planetId, year);
    return {
      temperatureCelsius: lerp(previousTargets.temperatureCelsius, currentTargets.temperatureCelsius, progress),
      pressureAtm: lerp(previousTargets.pressureAtm, currentTargets.pressureAtm, progress),
      oceanCoveragePercent: lerp(previousTargets.oceanCoveragePercent, currentTargets.oceanCoveragePercent, progress),
      o2Percent: lerp(previousTargets.o2Percent, currentTargets.o2Percent, progress),
      co2Percent: lerp(previousTargets.co2Percent, currentTargets.co2Percent, progress),
      n2Percent: lerp(previousTargets.n2Percent, currentTargets.n2Percent, progress),
      solarDayEarthDays: lerp(previousTargets.solarDayEarthDays, currentTargets.solarDayEarthDays, progress),
    };
  }

  computeVisualParams(planetId: string, year: number): Partial<PlanetVisualParams> | null {
    const tf = this.gameState.terraforming()[planetId];
    const phaseData = tf ? this.lookup.getPhaseData(planetId, tf.currentPhaseId) : null;
    if (!tf || !phaseData) return null;

    const variant = this.lookup.resolveVariant(tf);
    const currentTargets: VisualTargetSet = phaseData.visualTargets[variant] ?? phaseData.visualTargets['default'] ?? {};
    const previousPhaseData = this.lookup.getPreviousPhaseData(planetId, phaseData.order);
    const previousTargets: VisualTargetSet = previousPhaseData
      ? (previousPhaseData.visualTargets[variant] ?? previousPhaseData.visualTargets['default'] ?? {})
      : {};
    const progress = this.getPhaseProgress(planetId, year);

    const result: Partial<PlanetVisualParams> = {
      waterGrowthRadius: lerp(previousTargets.waterGrowthRadius ?? 0, currentTargets.waterGrowthRadius ?? 0, progress),
      waterOpacity: lerp(previousTargets.waterOpacity ?? 0, currentTargets.waterOpacity ?? 0, progress),
      greenGrowthRadius: lerp(previousTargets.greenGrowthRadius ?? 0, currentTargets.greenGrowthRadius ?? 0, progress),
      greenOpacity: lerp(previousTargets.greenOpacity ?? 0, currentTargets.greenOpacity ?? 0, progress),
      lavaOpacity: lerp(previousTargets.lavaOpacity ?? 0, currentTargets.lavaOpacity ?? 0, progress),
      lavaHueShift: lerp(previousTargets.lavaHueShift ?? 0, currentTargets.lavaHueShift ?? 0, progress),
      cloudOpacity: lerp(previousTargets.cloudOpacity ?? 0, currentTargets.cloudOpacity ?? 0, progress),
      atmosphereDensity: lerp(previousTargets.atmosphereDensity ?? 0, currentTargets.atmosphereDensity ?? 0, progress),
      cloudRotationSpeed: lerp(previousTargets.cloudRotationSpeed ?? 0, currentTargets.cloudRotationSpeed ?? 0, progress),
    };
    if (previousTargets.atmosphereColor || currentTargets.atmosphereColor) {
      result.atmosphereColor = lerpColor(
        previousTargets.atmosphereColor ?? '#000000',
        currentTargets.atmosphereColor ?? '#000000',
        progress,
      );
    }
    return result;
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
    const europaPenalty =
      phase.planetId === 'venus' && phase.id === 'venus_phase_1_cooling' && tf.venusOpeningDecision === 'europa_impact'
        ? 25
        : 0;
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
        stateFlags: {},
        dysonShadeInTransit: [],
        asteroidDeliveries: [],
        waterLevelKm3: 0,
      });
    }
  }

  advancePhase(planetId: string, year: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const completedPhaseId = tf.currentPhaseId;
    this.gameState.markTerraformingPhaseComplete(planetId, completedPhaseId);
    this.gameState.advanceTerraformingPhase(planetId);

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
        !(phase.prerequisiteCrossFlags?.some((flag) => !flags.has(flag))) &&
        (!phase.pathVariant ||
          (phase.pathVariant === 'wild_venus' && updatedTf.venusOpeningDecision === 'wild') ||
          (phase.pathVariant === 'europa_impact' && updatedTf.venusOpeningDecision === 'europa_impact')));

    const completedPhase = planetData.phases.find((phase) => phase.id === completedPhaseId);
    if (completedPhase?.completionCultureEventId && this.data.getCultureEvent(completedPhase.completionCultureEventId)) {
      this.gameState.addPriorityEvent(completedPhase.completionCultureEventId, year);
    }
    if (!nextPhase) return;

    this.gameState.setTerraformingPhase(
      planetId,
      nextPhase.id,
      year,
      this.computeEffectiveDuration(nextPhase, updatedTf),
    );
    this.eventBus.terraformingPhaseChanged$.next({ planetId, phase: nextPhase.order });
  }
}
