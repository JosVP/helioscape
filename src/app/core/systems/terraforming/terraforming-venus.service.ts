import { globalCultureEventRequest } from '@app/core/models/culture-event.model';
import { Injectable, effect, inject, untracked } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { EuropaImpactConfig, JovianExportSourceId, ResourceStore } from '@app/core/models';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingEuropaEligibilityService } from './terraforming-europa-eligibility.service';
import { TerraformingMoonImpactService } from './terraforming-moon-impact.service';
import * as europa from './terraforming-europa';

@Injectable({ providedIn: 'root' })
export class TerraformingVenusService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly eligibility = inject(TerraformingEuropaEligibilityService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly moonImpact = inject(TerraformingMoonImpactService);
  private readonly debug = inject(DebugService);
  constructor() {
    effect(() => {
      this.debug.crashEuropa();
      this.debug.enableTerraforming();
      const venusUnlocked = this.gameState.planetUnlocks()['venus']?.status === 'unlocked';
      const decision = this.gameState.terraforming()['venus']?.venusOpeningDecision;
      if (!venusUnlocked || (decision !== null && decision !== undefined)) return;
      untracked(() => this.processDebugYear(this.gameState.gameYear()));
    });
  }

  processDebugYear(year: number): void {
    if (!this.debug.crashEuropa() || !this.debug.enableTerraforming()) return;
    const venusUnlocked = this.gameState.planetUnlocks()['venus']?.status === 'unlocked';
    const decision = this.gameState.terraforming()['venus']?.venusOpeningDecision;
    if (venusUnlocked && (decision === null || decision === undefined)) {
      this.crashEuropaImmediately(year);
    }
  }

  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    const year = this.gameState.gameYear();
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null || !this.eligibility.hasOperationalMassDriver()) return;

    if (decision === 'europa_impact') {
      this.commitMoonImpact('europa');
      return;
    }

    this.gameState.setVenusOpeningDecision('wild');
    this.gameState.setCrossPlanetFlag('venus', 'venus_wild_committed');
    this.unlockVenusCoolingPhase(year);
  }

  commitMoonImpact(source: JovianExportSourceId): void {
    this.moonImpact.commit(source);
  }

  unlockVenusCoolingAfterEuropaImpactReveal(): void {
    const europa = this.gameState.europaState();
    const venusTf = this.gameState.terraforming()['venus'];
    if (europa.impacted && venusTf?.venusOpeningDecision === 'europa_impact') {
      this.unlockVenusCoolingPhase(this.gameState.gameYear());
    }
  }

  checkCrossPlanetFlows(year: number, requestImpactEvent = true): void {
    this.gameState.completeDueEuropaImpactMission(year);
    this.beginEuropaMissionWhenFleetArrives(year);
    const europa = this.gameState.europaState();
    if (!europa.missionAuthorised || europa.impacted || year < europa.impactYear) return;

    this.gameState.setEuropaImpacted();
    const source = this.gameState.europaImpactMission().moonId;
    if (source === 'europa') this.gameState.setCrossPlanetFlag('venus', 'venus_europa_impacted');
    this.applyEuropaImpactEffects();

    const eventId = source === 'europa' ? 'ce_venus_europa_impact' : 'ce_venus_moon_impact';
    if (requestImpactEvent && this.data.getCultureEvent(eventId)) {
      this.eventBus.cultureEventRequested$.next(globalCultureEventRequest(eventId, true));
    }
  }

  private crashEuropaImmediately(year: number): void {
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null) return;
    this.markEuropaImpactCommitted(this.getEuropaImpactConfig());
    this.commitEuropaImpact(year, year);
    this.checkCrossPlanetFlows(year, false);
    this.unlockVenusCoolingAfterEuropaImpactReveal();
  }

  private commitEuropaImpact(transitStartYear: number, impactYear: number): void {
    const config = this.getEuropaImpactConfig();
    if (!config) return;
    this.gameState.setVenusOpeningDecision('europa_impact');
    this.gameState.setCrossPlanetFlag('venus', 'europa_impact_committed');
    if (this.gameState.europaImpactMission().moonId === 'europa') {
      this.gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved');
    }
    this.gameState.startEuropaImpactMission(transitStartYear, impactYear);
    this.gameState.authoriseEuropa(impactYear);
  }

  private markEuropaImpactCommitted(config: EuropaImpactConfig | null | undefined): void {
    if (!config) throw new Error('Missing Europa impact configuration');
    this.gameState.setEuropaSolarDayResult(
      europa.rollEuropaSolarDay(config.solarDayEarthDays),
      europa.rollEuropaOceanCoverage(config.waterCoveragePercent),
    );
    this.gameState.setVenusOpeningDecision('europa_impact');
    this.gameState.setCrossPlanetFlag('venus', 'europa_impact_committed');
    this.gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved');
  }

  private beginEuropaMissionWhenFleetArrives(year: number): void {
    const venus = this.gameState.terraforming()['venus'];
    const mission = this.gameState.europaImpactMission();
    if (
      venus?.venusOpeningDecision !== 'europa_impact' ||
      mission?.status !== 'native' ||
      !this.moonImpact.isRedirectionOperational(mission.moonId)
    )
      return;
    const config = this.getEuropaImpactConfig();
    if (!config) return;
    this.commitEuropaImpact(year, year + config.redirectionYears);
  }

  private unlockVenusCoolingPhase(year: number): void {
    const venusTf = this.gameState.terraforming()['venus'];
    const coolingPhase = this.data
      .getTerraformingPlanet('venus')
      .phases.find((phase) => phase.id === 'venus_phase_1_cooling');
    if (!venusTf || !coolingPhase) return;

    if (!venusTf.completedPhaseIds.includes('venus_opening_decision')) {
      this.gameState.markTerraformingPhaseComplete('venus', 'venus_opening_decision', year);
      this.gameState.advanceTerraformingPhase('venus');
    }
    if (venusTf.currentPhaseId === coolingPhase.id) return;

    const updatedTf = this.gameState.terraforming()['venus'] ?? venusTf;
    this.gameState.setTerraformingPhase(
      'venus',
      coolingPhase.id,
      year,
      this.progression.computeEffectiveDuration(coolingPhase, updatedTf),
      this.environment.getConditions('venus') ?? undefined
    );
    this.eventBus.terraformingPhaseChanged$.next({ planetId: 'venus', phase: coolingPhase.order });
  }

  private applyEuropaImpactEffects(): void {
    const currentVenus = this.gameState.planets()['venus'];
    const config = this.getEuropaImpactConfig();
    if (!currentVenus || !config) return;
    const result = this.gameState.europaState();

    this.gameState.updatePlanetEnvironment('venus', {
      temperatureCelsius: currentVenus.temperatureCelsius + config.temperatureIncreaseCelsius,
      atmospherePressure: currentVenus.atmospherePressure + config.atmospherePressureDeltaAtm,
      waterCoveragePercent: result.venusOceanCoverageResult,
      solarDayEarthDays: result.venusSolarDayResult,
    });
  }

  private getEuropaImpactConfig(): EuropaImpactConfig | null {
    return this.moonImpact.getConfig(this.gameState.europaImpactMission().moonId);
  }

  getEuropaImpactBlockers(): string[] {
    return this.getEuropaImpactCommitmentBlockers();
  }
  getEuropaImpactCost(): ResourceStore | null {
    return this.moonImpact.getCost('europa');
  }
  getEuropaImpactCommitmentBlockers(): string[] {
    return this.moonImpact.getBlockers('europa');
  }
  getMoonImpactCost(source: JovianExportSourceId): ResourceStore | null {
    return this.moonImpact.getCost(source);
  }
  getMoonImpactBlockers(source: JovianExportSourceId): string[] {
    return this.moonImpact.getBlockers(source);
  }

  getVenusOpeningBlockers(): string[] {
    return this.eligibility.hasOperationalMassDriver() ? [] : ['Requires an operational Mercury mass driver'];
  }
}
