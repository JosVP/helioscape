import { Injectable, inject } from '@angular/core';
import type { ColonizationPlanetId } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { getCurrentSettlementTier } from './colonization/colonization-current-tier';
import { getNextSettlementTier, getSettlementTierThreshold } from './colonization/colonization-tier';
import { grantDebugEarthSettlers } from './colonization/colonization-settler-pool';
import { getOceanGeographyInput } from './colonization/colonization-ocean-geography';

/** Development-build scenario mutations. Every public action is inert in production. */
@Injectable({ providedIn: 'root' })
export class ColonizationDebugControlsService {
  private readonly debug = inject(DebugService);
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly data = inject(DataService);
  private readonly uiState = inject(ColonizationUiStateService);

  readonly enabled = this.debug.debugEnabled;

  forceYear(year: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled() || !Number.isInteger(year) || year < 0) return false;
    this.gameState.hydrate({ ...this.gameState.serialise(), gameYear: year });
    return true;
  }

  forcePhase(planetId: ColonizationPlanetId, phaseId: string): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled() || !this.gameState.terraforming()[planetId]) return false;
    const phase = this.data.getTerraformingPlanet(planetId).phases
      .find((item) => item.id === phaseId);
    if (!phase) return false;
    const duration = Math.round((phase.baseDurationYears.min + phase.baseDurationYears.max) / 2);
    this.gameState.setTerraformingPhase(planetId, phase.id, this.gameState.gameYear(), duration);
    return true;
  }

  grantSettlers(planetId: ColonizationPlanetId, amount: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled() || !Number.isFinite(amount) || Math.floor(amount) <= 0) return false;
    void planetId;
    const state = this.gameState.colonization();
    const grant = Math.floor(amount);
    if (!Number.isSafeInteger(state.earthSettlerPool.availableSettlers + grant)) return false;
    const pool = grantDebugEarthSettlers(state.earthSettlerPool, grant);
    this.gameState.setColonizationState({ ...state, earthSettlerPool: pool });
    return true;
  }

  grantResources(amount: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled() || !Number.isFinite(amount) || amount <= 0) return false;
    const value = Math.floor(amount);
    this.gameState.updateMercuryResources({ commonOre: value, rareMetals: value,
      polarVolatiles: value });
    return true;
  }

  selectProjection(phaseId: string | null): boolean {
    if (!this.enabled()) return false;
    this.uiState.selectProjectionPhase(phaseId);
    return true;
  }

  setSettlement(planetId: ColonizationPlanetId, settlementId: string,
    population: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled() || !Number.isFinite(population)) return false;
    return this.gameState.setColonizationSettlementPopulation(planetId, settlementId, population);
  }

  crossNextThreshold(planetId: ColonizationPlanetId, settlementId: string): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled()) return false;
    const settlement = this.gameState.colonization()[planetId].settlements[settlementId];
    if (!settlement) return false;
    const terraforming = this.gameState.terraforming()[planetId];
    const ocean = getOceanGeographyInput(this.data, planetId, terraforming, {
      planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted,
    });
    const current = getCurrentSettlementTier(settlement, this.data.getColonizationPlanet(planetId),
      terraforming, this.data, ocean);
    if (current?.status !== 'ready') return false;
    const next = getNextSettlementTier(current.tier);
    if (!next) return false;
    const threshold = getSettlementTierThreshold(current.capacityFactors,
      this.data.getColonizationPopulationTuning(), next);
    if (threshold === null) return false;
    return this.gameState.setColonizationSettlementPopulation(planetId, settlementId,
      Math.max(settlement.population, threshold));
  }

  prepareVenusPath(path: 'wild' | 'europa_impact', settlementId: string | null): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.enabled()) return false;
    if (path === 'wild' && this.gameState.europaState().impacted) return false;
    let solarDay: number;
    let oceanCoverage = 30;
    if (path === 'europa_impact') {
      const config = this.data.getTerraformingPlanet('venus').openingDecision?.choices
        .find(choice => choice.europaImpactConfig)?.europaImpactConfig;
      if (!config) throw new Error('Missing Europa impact solar-day configuration');
      const previousDay = this.gameState.europaState().venusSolarDayResult;
      solarDay = previousDay >= config.solarDayEarthDays.min && previousDay <= config.solarDayEarthDays.max
        ? previousDay : config.solarDayEarthDays.min;
      const previousCoverage = this.gameState.europaState().venusOceanCoverageResult;
      oceanCoverage = previousCoverage >= config.waterCoveragePercent.min
        && previousCoverage <= config.waterCoveragePercent.max
        ? previousCoverage : config.waterCoveragePercent.min;
    } else {
      const initialDay = this.data.getAllPlanets().find(planet => planet.id === 'venus')?.initialState.solarDayEarthDays;
      if (initialDay === undefined || !Number.isFinite(initialDay) || initialDay <= 0) {
        throw new Error('Missing initial Venus solar-day configuration');
      }
      solarDay = initialDay;
    }
    this.gameState.setVenusOpeningDecision(path);
    if (path === 'europa_impact') {
      this.gameState.setEuropaSolarDayResult(solarDay, oceanCoverage);
      this.gameState.setEuropaImpacted();
    }
    if (path === 'wild') this.gameState.addTerraformingChoiceNew('venus', 'venus_p3a_terminator_rail');
    this.gameState.unlockTech('venus_cloud_settlement_descent');
    this.gameState.updatePlanetEnvironment('venus', { waterCoveragePercent: oceanCoverage,
      solarDayEarthDays: solarDay });
    this.forcePhase('venus', path === 'wild' ? 'venus_phase_3_wild' : 'venus_phase_3_europa');
    this.grantSettlers('venus', 200_000);
    this.grantResources(5000);
    if (settlementId) this.crossNextThreshold('venus', settlementId);
    return true;
  }

}
