import { globalCultureEventRequest } from '@app/core/models/culture-event.model';
import { Injectable, effect, inject, untracked } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { EuropaImpactConfig } from '@app/core/models';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';
import { MercuryBuildService } from '../mercury-build.service';
import { LogisticsService } from '../logistics.service';
import * as europa from './terraforming-europa';

@Injectable({ providedIn: 'root' })
export class TerraformingVenusService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly requirements = inject(TerraformingRequirementService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly costs = inject(TerraformingCostService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly logistics = inject(LogisticsService);
  private readonly debug = inject(DebugService);
  constructor() {
    effect(() => {
      if (!this.debug.crashEuropa() || !this.debug.enableTerraforming()) return;
      const venusUnlocked = this.gameState.planetUnlocks()['venus']?.status === 'unlocked';
      const decision = this.gameState.terraforming()['venus']?.venusOpeningDecision;
      const year = this.gameState.gameYear();
      if (!venusUnlocked || (decision !== null && decision !== undefined)) return;
      untracked(() => this.crashEuropaImmediately(year));
    });
  }

  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    const year = this.gameState.gameYear();
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null || !this.hasOperationalMassDriver()) return;

    if (decision === 'europa_impact') {
      const europaMission = this.gameState.europaImpactMission();
      if (europaMission && europaMission.status !== 'native') return;
      const choice = this.getEuropaImpactChoice();
      if (!choice || this.getEuropaImpactCommitmentBlockers().length > 0) return;
      for (const componentId of europa.EUROPA_REDIRECTION_COMPONENT_IDS) {
        if (
          this.mercuryBuild.countQueuedAndBuilt(componentId, 'europa') === 0 &&
          !this.mercuryBuild.queueComponent(componentId, 'europa')
        )
          return;
      }
      this.costs.deductCost(choice.cost);
      this.markEuropaImpactCommitted();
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

  checkCrossPlanetFlows(year: number, requestImpactEvent = true): void {
    this.gameState.completeDueEuropaImpactMission(year);
    this.beginEuropaMissionWhenFleetArrives(year);
    const europa = this.gameState.europaState();
    if (!europa.missionAuthorised || europa.impacted || year < europa.impactYear) return;

    this.gameState.setEuropaImpacted();
    this.gameState.setCrossPlanetFlag('venus', 'venus_europa_impacted');
    this.applyEuropaImpactEffects(this.gameState.europaState().venusSolarDayResult);

    if (requestImpactEvent && this.data.getCultureEvent('ce_venus_europa_impact')) {
      this.eventBus.cultureEventRequested$.next(globalCultureEventRequest('ce_venus_europa_impact', true));
    }
  }

  private crashEuropaImmediately(year: number): void {
    this.progression.ensurePlanetStateSeeded(year);
    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null) return;
    this.commitEuropaImpact(year, year);
    this.checkCrossPlanetFlows(year, false);
    this.unlockVenusCoolingAfterEuropaImpactReveal();
  }

  private commitEuropaImpact(transitStartYear: number, impactYear: number): void {
    const config = this.getEuropaImpactConfig();
    if (!config) return;
    this.gameState.setVenusOpeningDecision('europa_impact');
    this.gameState.setCrossPlanetFlag('venus', 'europa_impact_committed');
    this.gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved');
    this.gameState.startEuropaImpactMission(transitStartYear, impactYear);
    this.gameState.authoriseEuropa(impactYear);
    this.gameState.setEuropaSolarDayResult(europa.rollEuropaSolarDay(config.solarDayEarthDays));
  }

  private markEuropaImpactCommitted(): void {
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
      !this.hasOperationalEuropaRedirectionSystem()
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
      this.environment.getConditions('venus') ?? undefined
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
    return this.getEuropaImpactCommitmentBlockers();
  }

  getEuropaImpactCommitmentBlockers(): string[] {
    const choice = this.getEuropaImpactChoice();
    if (!choice) return ['Europa impact data missing'];
    const blockers = this.requirements.getNonInfrastructureChoiceBlockers('venus', choice);
    if (!this.hasOperationalMassDriver())
      blockers.unshift('Requires an operational Mercury mass driver');
    if (!this.canFundEuropaImpact(choice.cost))
      blockers.push('Insufficient Mercury resources for impact and redirection components');
    return blockers;
  }

  private canFundEuropaImpact(cost: {
    commonOre?: number;
    rareMetals?: number;
    polarVolatiles?: number;
  }): boolean {
    const componentCosts = europa.EUROPA_REDIRECTION_COMPONENT_IDS.filter(
      (componentId) => this.mercuryBuild.countQueuedAndBuilt(componentId, 'europa') === 0
    ).map((componentId) => this.data.getMercuryComponent(componentId)?.cost);
    return europa.canFundEuropaRedirection(
      this.gameState.mercuryAvailableResources(),
      cost,
      componentCosts
    );
  }

  private hasOperationalEuropaRedirectionSystem(): boolean {
    return europa.EUROPA_REDIRECTION_COMPONENT_IDS.every((componentId) =>
      this.logistics.isOperational('europa', componentId)
    );
  }
  getVenusOpeningBlockers(): string[] {
    return this.hasOperationalMassDriver() ? [] : ['Requires an operational Mercury mass driver'];
  }

  private hasOperationalMassDriver(): boolean {
    return (
      this.debug.mercuryBaseAvailable() ||
      this.gameState
        .mercuryBuildings()
        .some(
          (building) => building.buildingId === 'mass_driver' && building.status === 'operational'
        )
    );
  }

  private getEuropaImpactChoice() {
    return this.data
      .getTerraformingPlanet('venus')
      .openingDecision?.choices.find((item) => item.id === 'venus_od_europa_impact');
  }
}
