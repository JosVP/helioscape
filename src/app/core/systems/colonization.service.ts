import { Injectable, effect, inject, untracked } from '@angular/core';
import type {
  ColonizationCommitment, ColonizationPlanetId, ColonizationState, DevelopmentRequest,
  EuropaState, FoundingRequest, InvestmentPreset, PlanetTerraformingState, ResourceStore,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { advancePlanetColonization } from './colonization/colonization-simulation';
import {
  evaluateColonizationUnlock, type ColonizationUnlockEvaluation,
} from './colonization/colonization-unlock';
import { getCommitmentProgress } from './colonization/colonization-growth';

@Injectable({ providedIn: 'root' })
export class ColonizationService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      const terraforming = this.gameState.terraforming();
      const europa = this.gameState.europaState();
      untracked(() => this.processYear(year, terraforming, europa));
    });
  }

  getUnlockEvaluation(planetId: ColonizationPlanetId,
    year = this.gameState.gameYear()): ColonizationUnlockEvaluation {
    return evaluateColonizationUnlock(this.data.getColonizationPlanet(planetId), {
      year, terraforming: this.gameState.terraforming()[planetId], europa: this.gameState.europaState(),
    });
  }

  getCommitmentProgress(commitmentId: string, year = this.gameState.gameYear()): number | null {
    const commitment = Object.values(this.gameState.colonization())
      .flatMap((planet) => planet.commitments).find((item) => item.id === commitmentId);
    return commitment ? getCommitmentProgress(commitment, year) : null;
  }

  startFounding(request: FoundingRequest): boolean {
    const state = this.gameState.colonization()[request.planetId];
    const definition = this.data.getColonizationPlanet(request.planetId);
    const preset = this.getAffordablePreset(request.investmentPresetId);
    const region = request.regionId === null ? undefined
      : definition.regions.find((item) => item.id === request.regionId);
    const surfaceRegionInvalid = request.settlementType === 'surface' && !region;
    const regionOccupied = request.regionId !== null &&
      [...Object.values(state.settlements), ...state.commitments.filter((item) => item.kind === 'founding')]
        .some((item) => item.regionId === request.regionId);
    if (!state.isUnlocked || !state.unlockedSettlementTypes.includes(request.settlementType) ||
        surfaceRegionInvalid || regionOccupied || !preset || !validSettlers(request.settlers)) return false;

    const adjacent = region?.neighborRegionIds.some((neighborId) =>
      Object.values(state.settlements).some((settlement) => settlement.regionId === neighborId)) ?? false;
    const tuning = this.data.getColonizationShared();
    const duration = tuning.baseFoundingDurationYears * preset.durationMultiplier
      * (adjacent ? tuning.adjacentDurationMultiplier : 1);
    const year = this.gameState.gameYear();
    const commitment: ColonizationCommitment = {
      id: `founding:${request.settlementId}:${year}`, kind: 'founding', planetId: request.planetId,
      settlementId: request.settlementId, settlementName: request.settlementName,
      settlementType: request.settlementType, regionId: request.regionId,
      settlersCommitted: Math.floor(request.settlers), investmentPresetId: preset.id,
      mercuryCost: preset.mercuryCost, startedYear: year, completionYear: year + Math.ceil(duration),
      isCapital: Object.keys(state.settlements).length === 0,
    };
    return this.queueAndPay(commitment);
  }

  startDevelopment(request: DevelopmentRequest): boolean {
    const state = this.gameState.colonization()[request.planetId];
    const settlement = state.settlements[request.settlementId];
    const preset = this.getAffordablePreset(request.investmentPresetId);
    if (!state.isUnlocked || !settlement || !preset || !validSettlers(request.settlers) ||
        state.commitments.some((item) => item.settlementId === request.settlementId)) return false;
    const tuning = this.data.getColonizationShared();
    const year = this.gameState.gameYear();
    const commitment: ColonizationCommitment = {
      id: `development:${request.settlementId}:${request.targetStage}:${year}`,
      kind: 'development', planetId: request.planetId, settlementId: request.settlementId,
      targetStage: request.targetStage, settlersCommitted: Math.floor(request.settlers),
      investmentPresetId: preset.id, mercuryCost: preset.mercuryCost, startedYear: year,
      completionYear: year + Math.ceil(tuning.baseDevelopmentDurationYears * preset.durationMultiplier),
    };
    return this.queueAndPay(commitment);
  }

  private processYear(year: number, terraforming: Record<string, PlanetTerraformingState>,
    europa: EuropaState): void {
    let next: ColonizationState = this.gameState.colonization();
    if (Object.keys(next).length === 0) return;
    const tuning = this.data.getColonizationShared();
    for (const definition of this.data.getAllColonizationPlanets()) {
      const current = next[definition.planetId];
      const evaluation = evaluateColonizationUnlock(definition,
        { year, terraforming: terraforming[definition.planetId], europa });
      const unlocked = current.isUnlocked || evaluation.isUnlocked;
      const withUnlock = { ...current, isUnlocked: unlocked,
        unlockedByPolicyId: current.unlockedByPolicyId ?? evaluation.policy?.id ?? null,
        unlockedSettlementTypes: current.isUnlocked
          ? current.unlockedSettlementTypes : evaluation.policy?.settlementTypes ?? [] };
      next = { ...next, [definition.planetId]: advancePlanetColonization(withUnlock, year,
        definition, tuning, terraforming[definition.planetId]?.currentPhaseId ?? null) };
    }
    this.gameState.setColonizationState(next);
  }

  private getAffordablePreset(id: InvestmentPreset['id']): InvestmentPreset | null {
    const preset = this.data.getColonizationShared().investmentPresets.find((item) => item.id === id);
    return preset && canAfford(this.gameState.mercuryAvailableResources(), preset.mercuryCost)
      ? preset : null;
  }

  private queueAndPay(commitment: ColonizationCommitment): boolean {
    if (!this.gameState.queueColonizationCommitment(commitment)) return false;
    this.gameState.updateMercuryResources(negateCost(commitment.mercuryCost));
    return true;
  }
}

function validSettlers(value: number): boolean { return Number.isInteger(value) && value > 0; }
function canAfford(resources: ResourceStore, cost: Readonly<ResourceStore>): boolean {
  return resources.commonOre >= cost.commonOre && resources.rareMetals >= cost.rareMetals
    && resources.polarVolatiles >= cost.polarVolatiles;
}
function negateCost(cost: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: -cost.commonOre, rareMetals: -cost.rareMetals,
    polarVolatiles: -cost.polarVolatiles };
}
