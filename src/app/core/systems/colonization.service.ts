import { Injectable, effect, inject, untracked } from '@angular/core';
import type {
  ColonizationActionBlockReason, ColonizationActionEvaluation, ColonizationCommitment,
  ColonizationPlanetId, ColonizationState, DevelopmentRequest, EuropaState, FoundingRequest,
  InvestmentPreset, PlanetTerraformingState, ResourceStore,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  canAffordResources, getDevelopmentDuration, getFoundingEconomy, getNextDevelopmentStage,
} from './colonization/colonization-economy';
import { getCommitmentProgress } from './colonization/colonization-growth';
import { advancePlanetColonization } from './colonization/colonization-simulation';
import {
  evaluateColonizationUnlock, type ColonizationUnlockEvaluation,
} from './colonization/colonization-unlock';

const ZERO_RESOURCES: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
const REASON_LABELS: Readonly<Record<ColonizationActionBlockReason, string>> = {
  colonization_locked: 'Colonization prerequisites are not complete.',
  settlement_type_locked: 'This settlement type is not unlocked.',
  unknown_region: 'Selected region is unavailable.',
  region_occupied: 'Region already has a settlement or active commitment.',
  strategic_leap_blocked: 'Region must be reached through connected expansion.',
  invalid_settlers: 'Choose a valid settler allocation.',
  invalid_investment_preset: 'Choose a valid Mercury investment preset.',
  insufficient_settlers: 'Not enough settlers are available.',
  insufficient_mercury_resources: 'Mercury lacks one or more required resources.',
  duplicate_commitment: 'This settlement already has an active commitment.',
  unknown_settlement: 'Selected settlement is unavailable.',
  invalid_development_stage: 'Settlement cannot consolidate to that stage.',
  threshold_not_reached: 'Allocate enough settlers to reach the next threshold.',
};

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

  evaluateFounding(request: FoundingRequest): ColonizationActionEvaluation {
    const state = this.gameState.colonization()[request.planetId];
    const definition = this.data.getColonizationPlanet(request.planetId);
    const preset = this.getPreset(request.investmentPresetId);
    const region = request.regionId === null ? undefined
      : definition.regions.find((item) => item.id === request.regionId);
    if (!preset) return blocked('invalid_investment_preset');
    if (!region && request.settlementType === 'surface') return blocked('unknown_region');
    const economy = region ? getFoundingEconomy(region, state,
      this.data.getColonizationShared(), preset) : fallbackEconomy(preset);
    const result = { mercuryCost: economy.mercuryCost, durationYears: economy.durationYears,
      isAdjacent: economy.isAdjacent, isStrategicLeap: economy.isStrategicLeap };
    if (!state.isUnlocked) return blocked('colonization_locked', result, definition.lockedReason);
    if (!state.unlockedSettlementTypes.includes(request.settlementType)) {
      return blocked('settlement_type_locked', result);
    }
    const regionTaken = request.regionId !== null &&
      [...Object.values(state.settlements), ...state.commitments.filter((item) => item.kind === 'founding')]
        .some((item) => item.regionId === request.regionId);
    if (regionTaken) return blocked('region_occupied', result);
    if (state.commitments.some((item) => item.settlementId === request.settlementId)) {
      return blocked('duplicate_commitment', result);
    }
    if (economy.isStrategicLeap && region && !region.strategicLeapAllowed) {
      return blocked('strategic_leap_blocked', result);
    }
    const tuning = this.data.getColonizationShared();
    if (!Number.isInteger(request.settlers) || request.settlers < tuning.minimumFoundingSettlers) {
      return blocked('invalid_settlers', result);
    }
    if (request.settlers > state.availableSettlers) return blocked('insufficient_settlers', result);
    if (!canAffordResources(this.gameState.mercuryAvailableResources(), economy.mercuryCost)) {
      return blocked('insufficient_mercury_resources', result);
    }
    return valid(result);
  }

  startFounding(request: FoundingRequest): boolean {
    const evaluation = this.evaluateFounding(request);
    if (!evaluation.isValid) return false;
    const year = this.gameState.gameYear();
    const state = this.gameState.colonization()[request.planetId];
    const commitment: ColonizationCommitment = {
      id: `founding:${request.settlementId}:${year}`, kind: 'founding', planetId: request.planetId,
      settlementId: request.settlementId, settlementName: request.settlementName,
      settlementType: request.settlementType, regionId: request.regionId,
      settlersCommitted: request.settlers, investmentPresetId: request.investmentPresetId,
      mercuryCost: evaluation.mercuryCost, startedYear: year,
      completionYear: year + evaluation.durationYears, isCapital: Object.keys(state.settlements).length === 0,
    };
    return this.gameState.commitColonizationAction(commitment);
  }

  evaluateDevelopment(request: DevelopmentRequest): ColonizationActionEvaluation {
    const state = this.gameState.colonization()[request.planetId];
    const settlement = state.settlements[request.settlementId];
    const preset = this.getPreset(request.investmentPresetId);
    if (!preset) return blocked('invalid_investment_preset');
    const base = { mercuryCost: preset.mercuryCost,
      durationYears: getDevelopmentDuration(this.data.getColonizationShared(), preset),
      isAdjacent: false, isStrategicLeap: false };
    if (!state.isUnlocked) return blocked('colonization_locked', base);
    if (!settlement) return blocked('unknown_settlement', base);
    if (state.commitments.some((item) => item.settlementId === request.settlementId)) {
      return blocked('duplicate_commitment', base);
    }
    const next = getNextDevelopmentStage(settlement.developmentStage,
      this.data.getColonizationShared().developmentStages);
    if (!next || next.id !== request.targetStage) return blocked('invalid_development_stage', base);
    if (!Number.isInteger(request.settlers) || request.settlers <= 0) return blocked('invalid_settlers', base);
    if (request.settlers > state.availableSettlers) return blocked('insufficient_settlers', base);
    if (settlement.population + request.settlers < next.minimumPopulation) {
      return blocked('threshold_not_reached', base);
    }
    if (!canAffordResources(this.gameState.mercuryAvailableResources(), preset.mercuryCost)) {
      return blocked('insufficient_mercury_resources', base);
    }
    return valid(base);
  }

  startDevelopment(request: DevelopmentRequest): boolean {
    const evaluation = this.evaluateDevelopment(request);
    if (!evaluation.isValid) return false;
    const year = this.gameState.gameYear();
    const commitment: ColonizationCommitment = {
      id: `development:${request.settlementId}:${request.targetStage}:${year}`,
      kind: 'development', planetId: request.planetId, settlementId: request.settlementId,
      targetStage: request.targetStage, settlersCommitted: request.settlers,
      investmentPresetId: request.investmentPresetId, mercuryCost: evaluation.mercuryCost,
      startedYear: year, completionYear: year + evaluation.durationYears,
    };
    return this.gameState.commitColonizationAction(commitment);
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
      const justUnlocked = !current.isUnlocked && evaluation.isUnlocked;
      const withUnlock = { ...current, isUnlocked: current.isUnlocked || evaluation.isUnlocked,
        availableSettlers: current.availableSettlers + (justUnlocked ? definition.startingSettlers : 0),
        unlockedByPolicyId: current.unlockedByPolicyId ?? evaluation.policy?.id ?? null,
        unlockedSettlementTypes: current.isUnlocked
          ? current.unlockedSettlementTypes : evaluation.policy?.settlementTypes ?? [] };
      next = { ...next, [definition.planetId]: advancePlanetColonization(withUnlock, year,
        definition, tuning, terraforming[definition.planetId]?.currentPhaseId ?? null) };
    }
    this.gameState.setColonizationState(next);
  }

  private getPreset(id: InvestmentPreset['id']): InvestmentPreset | null {
    return this.data.getColonizationShared().investmentPresets.find((item) => item.id === id) ?? null;
  }
}

type EvaluationBase = Pick<ColonizationActionEvaluation,
  'mercuryCost' | 'durationYears' | 'isAdjacent' | 'isStrategicLeap'>;

function fallbackEconomy(preset: InvestmentPreset): EvaluationBase {
  return { mercuryCost: preset.mercuryCost, durationYears: 0,
    isAdjacent: false, isStrategicLeap: false };
}

function blocked(reason: ColonizationActionBlockReason, base: EvaluationBase = {
  mercuryCost: ZERO_RESOURCES, durationYears: 0, isAdjacent: false, isStrategicLeap: false,
}, customLabel?: string): ColonizationActionEvaluation {
  return { ...base, isValid: false, reason, reasonLabel: customLabel ?? REASON_LABELS[reason] };
}

function valid(base: EvaluationBase): ColonizationActionEvaluation {
  return { ...base, isValid: true, reason: null, reasonLabel: null };
}
