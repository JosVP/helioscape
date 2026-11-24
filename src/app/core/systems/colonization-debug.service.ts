import { Injectable, inject } from '@angular/core';
import type {
  ColonizationPlanetId, ColonizationSharedData, ResourceStore, SettlementDevelopmentStage,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from './colonization.service';
import type { ColonizationUnlockEvaluation } from './colonization/colonization-unlock';
import { getAnnualGrowthRate, getDiminishingReturns, getGrowthEase,
  getStageConfig } from './colonization/colonization-growth';
import { getNextDevelopmentStage } from './colonization/colonization-economy';
import { SettlementIdentityService } from './settlement-identity.service';

export interface ColonizationRegionDebugInspection {
  readonly regionId: string;
  readonly settlementId: string | null;
  readonly stage: SettlementDevelopmentStage;
  readonly nextPopulationThreshold: number | null;
  readonly growthEase: number;
  readonly diminishingReturns: number;
  readonly annualGrowthRate: number;
  readonly localIndustry: number;
  readonly selfSufficiency: number;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly baseMercuryCost: Readonly<ResourceStore>;
  readonly industryDiscountRate: number;
}

export interface ColonizationTransitionDebugInspection {
  readonly lastSettlerGrantYear: number;
  readonly lastProjectionPhaseId: string | null;
  readonly completedTransitionIds: readonly string[];
  readonly settlementTransitions: Readonly<Record<string, string | null>>;
  readonly historicalFacts: ReturnType<GameStateService['colonization']>['mars']['historicalFacts'];
  readonly settlementTags: Readonly<Record<string, readonly string[]>>;
  readonly timelineEntryIds: readonly string[];
}

export interface ColonizationDebugInspection {
  readonly unlock: ColonizationUnlockEvaluation;
  readonly adjacency: Readonly<Record<string, readonly string[]>>;
  readonly formulas: Pick<ColonizationSharedData, 'growth' | 'settlerCadence' | 'regionalEconomy'>;
  readonly output: ReturnType<ColonizationService['getPlanetOutput']>;
  readonly regions: readonly ColonizationRegionDebugInspection[];
  readonly transitionState: ColonizationTransitionDebugInspection;
}

/** Dev-mode-only colonization controls. All mutations are inert in production. */
@Injectable({ providedIn: 'root' })
export class ColonizationDebugService {
  private readonly debug = inject(DebugService);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly identity = inject(SettlementIdentityService);
  seedSettlers(planetId: ColonizationPlanetId, amount: number): boolean {
    if (!this.debug.debugEnabled() || !Number.isFinite(amount)) return false;
    this.gameState.addColonizationSettlers(planetId, Math.floor(amount));
    return true;
  }

  setSettlementPopulation(planetId: ColonizationPlanetId,
    settlementId: string, population: number): boolean {
    if (!this.debug.debugEnabled() || !Number.isFinite(population) ||
        !this.gameState.colonization()[planetId].settlements[settlementId]) return false;
    this.gameState.setColonizationSettlementPopulation(planetId, settlementId, population);
    return true;
  }

  inspect(planetId: ColonizationPlanetId): ColonizationDebugInspection | null {
    if (!this.debug.debugEnabled()) return null;
    const definition = this.data.getColonizationPlanet(planetId);
    const tuning = this.data.getColonizationShared();
    const state = this.gameState.colonization()[planetId];
    const output = this.colonization.getPlanetOutput(planetId);
    const phaseId = this.gameState.terraforming()[planetId]?.currentPhaseId ?? null;
    const standard = tuning.investmentPresets.find((preset) => preset.id === 'standard');
    return {
      unlock: this.colonization.getUnlockEvaluation(planetId),
      adjacency: Object.fromEntries(definition.regions.map((region) =>
        [region.id, [...region.neighborRegionIds]])),
      formulas: { growth: tuning.growth, settlerCadence: tuning.settlerCadence,
        regionalEconomy: tuning.regionalEconomy },
      output,
      regions: definition.regions.map((region) => {
        const settlement = Object.values(state.settlements)
          .find((item) => item.regionId === region.id);
        const stage = getStageConfig(settlement?.developmentStage ?? 'pioneer',
          tuning.developmentStages);
        const projection = phaseId === null ? undefined
          : region.projections.find((item) => item.phaseId === phaseId);
        const population = settlement?.population ?? 0;
        const regionalOutput = settlement
          ? output.settlements.find((item) => item.settlementId === settlement.id) : undefined;
        const evaluation = standard ? this.colonization.evaluateFounding({ planetId,
          settlementId: `debug:${region.id}`, settlementName: region.displayName,
          settlementType: 'surface', regionId: region.id,
          settlers: tuning.minimumFoundingSettlers, investmentPresetId: standard.id }) : null;
        return {
          regionId: region.id, settlementId: settlement?.id ?? null, stage: stage.id,
          nextPopulationThreshold: getNextDevelopmentStage(stage.id,
            tuning.developmentStages)?.minimumPopulation ?? null,
          growthEase: getGrowthEase(projection?.habitabilityStars ?? 0, stage, tuning),
          diminishingReturns: getDiminishingReturns(population,
            projection?.habitabilityStars ?? 0, tuning),
          annualGrowthRate: getAnnualGrowthRate(population,
            projection?.habitabilityStars ?? 0, stage, tuning),
          localIndustry: regionalOutput?.localIndustry ?? 0,
          selfSufficiency: regionalOutput?.selfSufficiency ?? 0,
          mercuryCost: evaluation?.mercuryCost ?? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
          baseMercuryCost: evaluation?.baseMercuryCost
            ?? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
          industryDiscountRate: evaluation?.industryDiscountRate ?? output.industryDiscountRate,
        };
      }),
      transitionState: { lastSettlerGrantYear: state.lastSettlerGrantYear,
        lastProjectionPhaseId: state.lastProjectionPhaseId,
        completedTransitionIds: [...state.completedTransitionIds],
        settlementTransitions: Object.fromEntries(Object.values(state.settlements)
          .map((settlement) => [settlement.id, settlement.transitionState?.status ?? null])),
        historicalFacts: state.historicalFacts,
        settlementTags: Object.fromEntries(Object.values(state.settlements).map((settlement) =>
          [settlement.id, this.identity.tags(planetId, settlement.id).map((tag) => tag.id)])),
        timelineEntryIds: this.identity.timeline(planetId).map((entry) => entry.id) },
    };
  }
}
