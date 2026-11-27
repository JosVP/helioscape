import { Injectable, inject } from '@angular/core';
import type { ColonizationPlanetId, SettlementType } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getNextDevelopmentStage } from './colonization/colonization-economy';

/** Development-build scenario mutations. Every public action is inert in production. */
@Injectable({ providedIn: 'root' })
export class ColonizationDebugControlsService {
  private readonly debug = inject(DebugService);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly uiState = inject(ColonizationUiStateService);

  readonly enabled = this.debug.debugEnabled;

  forceYear(year: number): boolean {
    if (!this.enabled() || !Number.isInteger(year) || year < 0) return false;
    this.gameState.hydrate({ ...this.gameState.serialise(), gameYear: year });
    return true;
  }

  forcePhase(planetId: ColonizationPlanetId, phaseId: string): boolean {
    if (!this.enabled() || !this.gameState.terraforming()[planetId]) return false;
    const phase = this.data.getTerraformingPlanet(planetId).phases
      .find((item) => item.id === phaseId);
    if (!phase) return false;
    const duration = Math.round((phase.baseDurationYears.min + phase.baseDurationYears.max) / 2);
    this.gameState.setTerraformingPhase(planetId, phase.id, this.gameState.gameYear(), duration);
    return true;
  }

  grantSettlers(planetId: ColonizationPlanetId, amount: number): boolean {
    if (!this.enabled() || !Number.isFinite(amount) || amount <= 0) return false;
    this.gameState.addColonizationSettlers(planetId, Math.floor(amount));
    return true;
  }

  grantResources(amount: number): boolean {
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
    population: number, type: SettlementType): boolean {
    if (!this.enabled() || !Number.isFinite(population)) return false;
    const state = this.gameState.colonization();
    const settlement = state[planetId].settlements[settlementId];
    if (!settlement) return false;
    const safePopulation = Math.max(0, Math.floor(population));
    const cloudSettlementState: typeof settlement.cloudSettlementState = type === 'cloud' ? 'active_lift'
      : type === 'marine' ? 'submerged' : 'grounded';
    const updated = { ...settlement, type, population: safePopulation,
      growthAnchorPopulation: safePopulation, growthAnchorYear: this.gameState.gameYear(),
      cloudSettlementState, transitionState: null };
    this.replaceSettlement(planetId, settlementId, updated);
    return true;
  }

  crossNextThreshold(planetId: ColonizationPlanetId, settlementId: string): boolean {
    if (!this.enabled()) return false;
    const settlement = this.gameState.colonization()[planetId].settlements[settlementId];
    if (!settlement) return false;
    const next = getNextDevelopmentStage(settlement.developmentStage,
      this.data.getColonizationShared().developmentStages);
    if (!next) return false;
    const population = Math.max(settlement.population, next.minimumPopulation);
    this.replaceSettlement(planetId, settlementId, { ...settlement, population,
      growthAnchorPopulation: population, growthAnchorYear: this.gameState.gameYear(),
      completedDevelopmentInvestments: next.minimumCompletedInvestments,
      developmentStage: next.id });
    return true;
  }

  prepareVenusPath(path: 'wild' | 'europa_impact', settlementId: string | null): boolean {
    if (!this.enabled()) return false;
    this.gameState.setVenusOpeningDecision(path);
    if (path === 'europa_impact') this.gameState.setEuropaImpacted();
    if (path === 'wild') this.gameState.addTerraformingChoiceNew('venus', 'venus_p3a_terminator_rail');
    this.gameState.unlockTech('venus_cloud_settlement_descent');
    this.gameState.updatePlanetEnvironment('venus', { waterCoveragePercent: 30,
      solarDayEarthDays: 117 });
    this.forcePhase('venus', path === 'wild' ? 'venus_phase_3_wild' : 'venus_phase_3_europa');
    this.grantSettlers('venus', 200_000);
    this.grantResources(5000);
    if (settlementId) this.crossNextThreshold('venus', settlementId);
    return true;
  }

  private replaceSettlement(planetId: ColonizationPlanetId, settlementId: string,
    settlement: ReturnType<GameStateService['colonization']>['mars']['settlements'][string]): void {
    const state = this.gameState.colonization();
    this.gameState.setColonizationState({ ...state, [planetId]: { ...state[planetId],
      settlements: { ...state[planetId].settlements, [settlementId]: settlement } } });
  }
}
