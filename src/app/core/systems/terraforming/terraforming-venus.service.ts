import { Injectable, effect, inject, untracked } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { EuropaImpactConfig } from '@app/core/models';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';

@Injectable({ providedIn: 'root' })
export class TerraformingVenusService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly requirements = inject(TerraformingRequirementService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly debug = inject(DebugService);

  constructor() {
    effect(() => {
      if (!this.debug.crashEuropa() || !this.debug.disableTerraformingStartingGate()) return;
      const venusUnlocked = this.gameState.planetUnlocks()['venus']?.status === 'unlocked';
      const decision = this.gameState.terraforming()['venus']?.venusOpeningDecision;
      const year = this.gameState.gameYear();
      if (!venusUnlocked || decision !== null && decision !== undefined) return;
      untracked(() => this.crashEuropaImmediately(year));
    });
  }

  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    const year = this.gameState.gameYear();
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null) return;

    if (decision === 'europa_impact') {
      const europaAlreadyRelocated = Object.values(this.gameState.terraforming())
        .some((state) => state.crossPlanetFlagsSet.includes('moon_relocated_europa'));
      if (europaAlreadyRelocated) return;
      const choice = this.getEuropaImpactChoice();
      if (!choice || this.requirements.hasNonInfrastructureChoiceBlockers('venus', choice)) return;
      if (!this.requirements.ensureChoiceInfrastructure(choice)) return;
      this.commitEuropaImpact(year, year + Math.floor(Math.random() * 21) + 20);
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

    if (!this.debug.crashEuropa() && this.data.getCultureEvent('ce_venus_europa_impact')) {
      this.eventBus.cultureEventRequested$.next({ eventId: 'ce_venus_europa_impact', priority: true });
    }
  }

  private crashEuropaImmediately(year: number): void {
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null) return;
    this.commitEuropaImpact(year, year);
    this.checkCrossPlanetFlows(year);
    this.unlockVenusCoolingAfterEuropaImpactReveal();
  }

  private commitEuropaImpact(transitStartYear: number, impactYear: number): void {
    const config = this.getEuropaImpactConfig();
    if (!config) return;
    this.gameState.setVenusOpeningDecision('europa_impact');
    this.gameState.setCrossPlanetFlag('venus', 'europa_impact_committed');
    this.gameState.setCrossPlanetFlag('venus', 'moon_relocated_europa');
    this.gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved');
    this.gameState.setTerraformingStateFlag('venus', 'europaTransitStartYear', transitStartYear);
    this.gameState.authoriseEuropa(impactYear);
    const { min, max } = config.solarDayEarthDays;
    this.gameState.setEuropaSolarDayResult(min + Math.random() * (max - min));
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
      this.environment.getConditions('venus') ?? undefined,
    );
    this.eventBus.terraformingPhaseChanged$.next({ planetId: 'venus', phase: coolingPhase.order });
  }

  private applyEuropaImpactEffects(solarDayEarthDays: number): void {
    const currentVenus = this.gameState.planets()['venus'];
    const config = this.getEuropaImpactConfig();
    if (!currentVenus || !config) return;

    this.gameState.updatePlanetEnvironment('venus', {
      temperatureCelsius: currentVenus.temperatureCelsius + config.temperatureIncreaseCelsius,
      atmospherePressure: currentVenus.atmospherePressure + config.atmospherePressureDeltaAtm,
      waterCoveragePercent: config.waterCoveragePercent,
      solarDayEarthDays,
    });
  }

  private getEuropaImpactConfig(): EuropaImpactConfig | null {
    return this.getEuropaImpactChoice()?.europaImpactConfig ?? null;
  }

  getEuropaImpactBlockers(): string[] {
    const choice = this.getEuropaImpactChoice();
    return choice ? this.requirements.getChoiceBlockers('venus', choice) : ['Europa impact data missing'];
  }

  private getEuropaImpactChoice() {
    return this.data.getTerraformingPlanet('venus').openingDecision?.choices
      .find((item) => item.id === 'venus_od_europa_impact');
  }
}
