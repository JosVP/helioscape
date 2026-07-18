import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingProgressionService } from './terraforming-progression.service';

@Injectable({ providedIn: 'root' })
export class TerraformingVenusService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly progression = inject(TerraformingProgressionService);

  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    const year = this.gameState.gameYear();
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null) return;

    if (decision === 'europa_impact') {
      this.gameState.setVenusOpeningDecision('europa_impact');
      this.gameState.setCrossPlanetFlag('venus', 'europa_impact_committed');
      this.gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved');
      this.gameState.setTerraformingStateFlag('venus', 'europaTransitStartYear', year);
      this.gameState.authoriseEuropa(year + Math.floor(Math.random() * 21) + 20);
      this.gameState.setEuropaSolarDayResult(2 + Math.random() * 6);
      return;
    }

    this.gameState.setVenusOpeningDecision('wild');
    this.gameState.setCrossPlanetFlag('venus', 'venus_wild_committed');
    this.unlockVenusCoolingPhase(year);
  }

  unlockVenusCoolingAfterEuropaImpactReveal(): void {
    const europa = this.gameState.europaState();
    const venusTf = this.gameState.terraforming()['venus'];
    if (europa.impacted && venusTf?.venusOpeningDecision === 'europa_impact') {
      this.unlockVenusCoolingPhase(this.gameState.gameYear());
    }
  }

  checkCrossPlanetFlows(year: number): void {
    const europa = this.gameState.europaState();
    if (!europa.missionAuthorised || europa.impacted || year < europa.impactYear) return;

    this.gameState.setEuropaImpacted();
    this.gameState.setCrossPlanetFlag('venus', 'venus_europa_impacted');
    this.applyEuropaImpactEffects(this.gameState.europaState().venusSolarDayResult);

    if (this.data.getCultureEvent('ce_venus_europa_impact')) {
      this.eventBus.cultureEventRequested$.next({ eventId: 'ce_venus_europa_impact', priority: true });
    }
  }

  private unlockVenusCoolingPhase(year: number): void {
    const venusTf = this.gameState.terraforming()['venus'];
    const coolingPhase = this.data.getTerraformingPlanet('venus').phases.find((phase) => phase.id === 'venus_phase_1_cooling');
    if (!venusTf || !coolingPhase) return;

    if (!venusTf.completedPhaseIds.includes('venus_opening_decision')) {
      this.gameState.markTerraformingPhaseComplete('venus', 'venus_opening_decision');
      this.gameState.advanceTerraformingPhase('venus');
    }
    if (venusTf.currentPhaseId === coolingPhase.id) return;

    const updatedTf = this.gameState.terraforming()['venus'] ?? venusTf;
    this.gameState.setTerraformingPhase(
      'venus',
      coolingPhase.id,
      year,
      this.progression.computeEffectiveDuration(coolingPhase, updatedTf),
    );
    this.eventBus.terraformingPhaseChanged$.next({ planetId: 'venus', phase: coolingPhase.order });
  }

  private applyEuropaImpactEffects(solarDayEarthDays: number): void {
    const currentVenus = this.gameState.planets()['venus'];
    if (!currentVenus) return;

    const venusData = this.data.getTerraformingPlanet('venus');
    const phase1 = venusData.phases.find((phase) => phase.id === 'venus_phase_1_cooling');
    const defaultTargets = phase1?.conditionTargets['default'];
    const europaTargets = phase1?.conditionTargets['europa_impact'];
    const pressureDelta = defaultTargets && europaTargets
      ? Math.max(0, europaTargets.pressureAtm - defaultTargets.pressureAtm)
      : 5;
    const spinSpeed = 0.8 - ((solarDayEarthDays - 2) / 6) * 0.4;
    const visualTargets = venusData.phases
      .map((phase) => phase.visualTargets['europa_impact'])
      .find((targets) => (targets?.waterOpacity ?? 0) > 0 || (targets?.waterGrowthRadius ?? 0) > 0);
    const conditionTargets = venusData.phases
      .map((phase) => phase.conditionTargets['europa_impact'])
      .find((targets) => targets !== undefined && targets.oceanCoveragePercent > 0);

    this.gameState.setPlanetTemperature('venus', currentVenus.temperatureCelsius + 60);
    this.gameState.setVenusSolarDay(solarDayEarthDays);
    this.gameState.updatePlanetVisualParams('venus', {
      axisSpinSpeed: spinSpeed,
      axisRotationDirection: 'prograde',
      waterOpacity: visualTargets?.waterOpacity ?? 0.42,
      waterGrowthRadius: visualTargets?.waterGrowthRadius ?? 0.35,
    });
    this.gameState.setVenusWaterCoverage(conditionTargets?.oceanCoveragePercent ?? 42);
    this.gameState.setPlanetAtmosphere('venus', currentVenus.atmospherePressure + pressureDelta);
  }
}
