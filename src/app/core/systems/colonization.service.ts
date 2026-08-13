import { Injectable, effect, inject, untracked } from '@angular/core';
import type { ColonizationActionEvaluation, ColonizationCommitment, ColonizationPlanetId,
  ColonizationSimulationEvent, ColonizationState, DevelopmentRequest, EuropaState, FoundingRequest,
  PlanetColonizationOutput, PlanetTerraformingState, SettlementRegionalOutput } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { blocked, fallbackEconomy, valid } from './colonization/colonization-action-evaluation';
import { canAffordResources, getDevelopmentEconomy, getFoundingEconomy, getNextDevelopmentStage } from './colonization/colonization-economy';
import { getCommitmentProgress } from './colonization/colonization-growth';
import { emitColonizationEvent } from './colonization/colonization-event-dispatch';
import { calculatePlanetOutput } from './colonization/colonization-output';
import { advancePlanetColonization } from './colonization/colonization-simulation';
import { validateSettlementName } from './colonization/settlement-name';
import { advanceColonizationHistory } from './colonization/colonization-history';
import { getActiveProjectionContext } from './colonization/colonization-projection';
import { getColonizationInvestmentPreset, getCurrentColonizationProjection } from './colonization/colonization-service-lookups';
import { advanceVenusTransitions } from '@app/core/services/game-state/venus-transition-state.reducer';
import { evaluateColonizationUnlock, type ColonizationUnlockEvaluation } from './colonization/colonization-unlock';
@Injectable({ providedIn: 'root' })
export class ColonizationService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly debug = inject(DebugService);
  private readonly eventBus = inject(EventBusService);
  constructor() {
    effect(() => {
      const year = this.gameState.gameYear(), terraforming = this.gameState.terraforming(),
        europa = this.gameState.europaState();
      untracked(() => this.processYear(year, terraforming, europa));
    });
  }
  getUnlockEvaluation(planetId: ColonizationPlanetId,
    year = this.gameState.gameYear()): ColonizationUnlockEvaluation {
    return evaluateColonizationUnlock(this.data.getColonizationPlanet(planetId), { year,
      terraforming: this.gameState.terraforming()[planetId], europa: this.gameState.europaState() },
      this.debug.enableColonization());
  }
  getCommitmentProgress(commitmentId: string, year = this.gameState.gameYear()): number | null {
    const commitment = Object.values(this.gameState.colonization())
      .flatMap((planet) => planet.commitments).find((item) => item.id === commitmentId);
    return commitment ? getCommitmentProgress(commitment, year) : null;
  }
  getPlanetOutput(planetId: ColonizationPlanetId): PlanetColonizationOutput {
    const tf = this.gameState.terraforming()[planetId];
    return calculatePlanetOutput(this.gameState.colonization()[planetId],
      this.data.getColonizationPlanet(planetId), this.data.getColonizationShared(),
      tf?.currentPhaseId ?? null, getActiveProjectionContext(tf));
  }
  getSettlementOutput(planetId: ColonizationPlanetId,
    settlementId: string): SettlementRegionalOutput | null {
    return this.getPlanetOutput(planetId).settlements
      .find((output) => output.settlementId === settlementId) ?? null;
  }
  evaluateFounding(request: FoundingRequest): ColonizationActionEvaluation {
    const state = this.gameState.colonization()[request.planetId];
    const definition = this.data.getColonizationPlanet(request.planetId);
    const preset = getColonizationInvestmentPreset(this.data, request.investmentPresetId);
    const region = request.regionId === null ? undefined
      : definition.regions.find((item) => item.id === request.regionId);
    if (!preset) return blocked('invalid_investment_preset');
    if (!region && request.settlementType === 'surface') return blocked('unknown_region');
    const output = this.getPlanetOutput(request.planetId);
    const economy = region ? getFoundingEconomy(region, state,
      this.data.getColonizationShared(), preset, output.localIndustry,
      getCurrentColonizationProjection(this.data, this.gameState.terraforming()[request.planetId],
        request.planetId, region.id)) : fallbackEconomy(preset);
    if (!state.isUnlocked) return blocked('colonization_locked', economy, definition.lockedReason);
    if (!state.unlockedSettlementTypes.includes(request.settlementType)) {
      return blocked('settlement_type_locked', economy);
    }
    const regionTaken = request.regionId !== null &&
      [...Object.values(state.settlements), ...state.commitments.filter((item) => item.kind === 'founding')]
        .some((item) => item.regionId === request.regionId);
    if (regionTaken) return blocked('region_occupied', economy);
    if (state.commitments.some((item) => item.settlementId === request.settlementId)) {
      return blocked('duplicate_commitment', economy);
    }
    const names = [...Object.values(state.settlements).map((item) => item.name),
      ...state.commitments.filter((item) => item.kind === 'founding')
        .map((item) => item.settlementName)];
    const name = validateSettlementName(request.settlementName, this.data.getColonizationShared().identity);
    if (!name.isValid) return blocked('invalid_settlement_name', economy, name.reason ?? undefined);
    if (!validateSettlementName(request.settlementName,
      this.data.getColonizationShared().identity, names).isValid) {
      return blocked('duplicate_settlement_name', economy, 'Choose a name not already used on this planet.');
    }
    if (economy.isStrategicLeap && region && !region.strategicLeapAllowed) {
      return blocked('strategic_leap_blocked', economy);
    }
    const tuning = this.data.getColonizationShared();
    if (!Number.isInteger(request.settlers) || request.settlers < tuning.minimumFoundingSettlers) {
      return blocked('invalid_settlers', economy);
    }
    if (request.settlers > state.availableSettlers) return blocked('insufficient_settlers', economy);
    if (!canAffordResources(this.gameState.mercuryAvailableResources(), economy.mercuryCost)) {
      return blocked('insufficient_mercury_resources', economy);
    }
    return valid(economy);
  }
  startFounding(request: FoundingRequest): boolean {
    const evaluation = this.evaluateFounding(request);
    if (!evaluation.isValid) return false;
    const year = this.gameState.gameYear();
    const commitment: ColonizationCommitment = {
      id: `founding:${request.settlementId}:${year}`, kind: 'founding', planetId: request.planetId,
      settlementId: request.settlementId, settlementName: request.settlementName,
      settlementType: request.settlementType, regionId: request.regionId,
      settlersCommitted: request.settlers, investmentPresetId: request.investmentPresetId,
      mercuryCost: evaluation.mercuryCost, startedYear: year,
      completionYear: year + evaluation.durationYears,
    };
    return this.gameState.commitColonizationAction(commitment);
  }
  evaluateDevelopment(request: DevelopmentRequest): ColonizationActionEvaluation {
    const state = this.gameState.colonization()[request.planetId];
    const settlement = state.settlements[request.settlementId];
    const preset = getColonizationInvestmentPreset(this.data, request.investmentPresetId);
    if (!preset) return blocked('invalid_investment_preset');
    if (!state.isUnlocked) return blocked('colonization_locked', fallbackEconomy(preset));
    if (!settlement) return blocked('unknown_settlement', fallbackEconomy(preset));
    const next = getNextDevelopmentStage(settlement.developmentStage,
      this.data.getColonizationShared().developmentStages);
    if (!next || next.id !== request.targetStage) {
      return blocked('invalid_development_stage', fallbackEconomy(preset));
    }
    const output = this.getPlanetOutput(request.planetId);
    const economy = getDevelopmentEconomy(settlement,
      getCurrentColonizationProjection(this.data, this.gameState.terraforming()[request.planetId],
        request.planetId, settlement.regionId), next,
      this.data.getColonizationShared(), preset, output.localIndustry);
    if (state.commitments.some((item) => item.settlementId === request.settlementId)) {
      return blocked('duplicate_commitment', economy);
    }
    if (!Number.isInteger(request.settlers) || request.settlers < 0) {
      return blocked('invalid_settlers', economy);
    }
    if (request.settlers > state.availableSettlers) return blocked('insufficient_settlers', economy);
    if (settlement.population + request.settlers < next.minimumPopulation) {
      return blocked('threshold_not_reached', economy);
    }
    if (!canAffordResources(this.gameState.mercuryAvailableResources(), economy.mercuryCost)) {
      return blocked('insufficient_mercury_resources', economy);
    }
    return valid(economy);
  }
  startDevelopment(request: DevelopmentRequest): boolean {
    const evaluation = this.evaluateDevelopment(request);
    if (!evaluation.isValid) return false;
    const year = this.gameState.gameYear();
    return this.gameState.commitColonizationAction({
      id: `development:${request.settlementId}:${request.targetStage}:${year}`,
      kind: 'development', planetId: request.planetId, settlementId: request.settlementId,
      targetStage: request.targetStage, settlersCommitted: request.settlers,
      investmentPresetId: request.investmentPresetId, mercuryCost: evaluation.mercuryCost,
      startedYear: year, completionYear: year + evaluation.durationYears,
    });
  }
  private processYear(year: number, terraforming: Record<string, PlanetTerraformingState>,
    europa: EuropaState): void {
    let next: ColonizationState = this.gameState.colonization();
    if (Object.keys(next).length === 0) return;
    const events: ColonizationSimulationEvent[] = [];
    const tuning = this.data.getColonizationShared();
    for (const definition of this.data.getAllColonizationPlanets()) {
      const current = next[definition.planetId];
      const tf = terraforming[definition.planetId];
      const phaseId = tf?.currentPhaseId ?? null;
      const projectionContext = getActiveProjectionContext(tf);
      const evaluation = evaluateColonizationUnlock(definition,
        { year, terraforming: terraforming[definition.planetId], europa },
        this.debug.enableColonization());
      const justUnlocked = !current.isUnlocked && evaluation.isUnlocked;
      const unlockId = `settlers:${definition.planetId}:unlock:${year}`;
      const withUnlock = { ...current, isUnlocked: current.isUnlocked || evaluation.isUnlocked,
        availableSettlers: current.availableSettlers + (justUnlocked ? definition.startingSettlers : 0),
        lastSettlerGrantYear: justUnlocked ? year : current.lastSettlerGrantYear,
        lastProjectionPhaseId: justUnlocked ? phaseId : current.lastProjectionPhaseId,
        completedTransitionIds: justUnlocked
          ? [...current.completedTransitionIds, unlockId] : current.completedTransitionIds,
        unlockedByPolicyId: current.unlockedByPolicyId ?? evaluation.policy?.id ?? null,
        unlockedSettlementTypes: current.isUnlocked
          ? current.unlockedSettlementTypes : evaluation.policy?.settlementTypes ?? [] };
      if (justUnlocked && definition.startingSettlers > 0) events.push({ kind: 'settlers_available',
        transitionId: unlockId, planetId: definition.planetId, amount: definition.startingSettlers,
        availableSettlers: withUnlock.availableSettlers, grantYear: year });
      const result = advancePlanetColonization(withUnlock, year, definition, tuning, phaseId,
        tf?.phaseStartYear, projectionContext);
      next = { ...next, [definition.planetId]: result.state };
      if (definition.planetId === 'venus') next = advanceVenusTransitions(next, year);
      const history = advanceColonizationHistory(current, next[definition.planetId], year,
        definition, tuning, phaseId, projectionContext);
      next = { ...next, [definition.planetId]: history.state };
      events.push(...result.events, ...history.events);
    }
    this.gameState.setColonizationState(next);
    events.forEach((event) => emitColonizationEvent(this.eventBus, event));
  }
}
