import { Injectable, inject } from '@angular/core';
import type {
  ColonizationPlanetId, ColonizationSharedData, ResourceStore, SettlementTier,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { ColonizationService } from './colonization.service';
import type { ColonizationUnlockEvaluation } from './colonization/colonization-unlock';
import { getNextSettlementTier, getOrdinarySettlementTier, getSettlementTierThreshold } from './colonization/colonization-tier';
import { SettlementIdentityService } from './settlement-identity.service';
import { grantDebugEarthSettlers } from './colonization/colonization-settler-pool';
import { getCurrentAnnualGrowthPercent } from './colonization/colonization-current-growth';
import { applyOceanGeography, findRegionProjection, getActiveProjectionContext } from './colonization/colonization-projection';
import { getOceanGeographyInput } from './colonization/colonization-ocean-geography';

export interface ColonizationRegionDebugInspection {
  readonly regionId: string;
  readonly settlementId: string | null;
  readonly stage: SettlementTier;
  readonly nextPopulationThreshold: number | null;
  readonly annualGrowthRate: number | null;
  readonly mercuryCost: Readonly<ResourceStore>;
  readonly baseMercuryCost: Readonly<ResourceStore>;
}

export interface ColonizationTransitionDebugInspection {
  readonly lastSettlerGrantYear: number | null;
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
  readonly formulas: Pick<ColonizationSharedData, 'growth' | 'settlerPool'>;
  readonly regions: readonly ColonizationRegionDebugInspection[];
  readonly transitionState: ColonizationTransitionDebugInspection;
}

/** Dev-mode-only colonization controls. All mutations are inert in production. */
@Injectable({ providedIn: 'root' })
export class ColonizationDebugService {
  private readonly debug = inject(DebugService);
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);
  private readonly identity = inject(SettlementIdentityService);
  seedSettlers(planetId: ColonizationPlanetId, amount: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.debug.debugEnabled() || !Number.isFinite(amount) || Math.floor(amount) <= 0) return false;
    const state = this.gameState.colonization();
    const grant = Math.floor(amount);
    if (!Number.isSafeInteger(state.earthSettlerPool.availableSettlers + grant)) return false;
    const pool = grantDebugEarthSettlers(state.earthSettlerPool, grant);
    void planetId;
    this.gameState.setColonizationState({ ...state, earthSettlerPool: pool });
    return true;
  }

  setSettlementPopulation(planetId: ColonizationPlanetId,
    settlementId: string, population: number): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    if (!this.debug.debugEnabled() || !Number.isFinite(population)) return false;
    const settlement = this.gameState.colonization()[planetId].settlements[settlementId];
    if (!settlement) return false;
    return this.gameState.setColonizationSettlementPopulation(planetId, settlementId, population);
  }

  inspect(planetId: ColonizationPlanetId): ColonizationDebugInspection | null {
    if (!this.debug.debugEnabled()) return null;
    const definition = this.data.getColonizationPlanet(planetId);
    const tuning = this.data.getColonizationShared();
    const colonization = this.gameState.colonization();
    const state = colonization[planetId];
    const terraforming = this.gameState.terraforming()[planetId];
    const phaseId = terraforming?.currentPhaseId ?? null;
    const projectionContext = getActiveProjectionContext(terraforming);
    const ocean = getOceanGeographyInput(this.data, planetId, terraforming, {
      planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted,
    });
    const standard = tuning.investmentPresets.find((preset) => preset.id === 'standard');
    const focus = this.data.getColonizationSettlementFocuses()[0]?.id;
    return {
      unlock: this.colonization.getUnlockEvaluation(planetId),
      adjacency: Object.fromEntries(definition.regions.map((region) =>
        [region.id, [...region.neighborRegionIds]])),
      formulas: { growth: tuning.growth, settlerPool: tuning.settlerPool },
      regions: definition.regions.map((region) => {
        const settlement = Object.values(state.settlements)
          .find((item) => item.kind === 'ordinary' && item.regionId === region.id);
        const rawProjection = findRegionProjection(region.projections, phaseId,
          projectionContext.activeVariant, projectionContext.activeChoiceIds);
        const projection = rawProjection && applyOceanGeography(region, rawProjection, projectionContext, ocean);
        const population = settlement?.population ?? 0;
        const regionSize = this.data.getColonizationMockRegionSize(planetId, region.id);
        const tierResult = projection && regionSize ? getOrdinarySettlementTier({
          planetId, regionId: region.id, regionSize, population,
          habitabilityStars: projection.habitabilityStars,
          populationTuning: this.data.getColonizationPopulationTuning(),
          economyTuning: this.data.getColonizationEconomyTuning(),
        }) : null;
        const tier: SettlementTier = tierResult?.status === 'ready' ? tierResult.tier : 'pioneer';
        const nextTier = tierResult?.status === 'ready' ? getNextSettlementTier(tier) : null;
        const nextPopulationThreshold = nextTier && tierResult?.status === 'ready'
          ? getSettlementTierThreshold(tierResult.capacityFactors,
            this.data.getColonizationPopulationTuning(), nextTier) : null;
        const evaluation = standard && focus ? this.colonization.evaluateFounding({ planetId,
          settlementId: `debug:${region.id}`, settlementName: region.displayName,
          environment: 'surface', primaryFocus: focus, regionId: region.id,
          settlers: tuning.minimumFoundingSettlers, investmentPresetId: standard.id }) : null;
        return {
          regionId: region.id, settlementId: settlement?.id ?? null, stage: tier,
          nextPopulationThreshold,
          annualGrowthRate: settlement
            ? mapGrowthPercent(getCurrentAnnualGrowthPercent(settlement, colonization, definition,
              terraforming, this.data, ocean, this.gameState.completedTechs()))
            : 0,
          mercuryCost: evaluation?.mercuryCost ?? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
          baseMercuryCost: evaluation?.baseMercuryCost
            ?? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        };
      }),
      transitionState: { lastSettlerGrantYear: this.gameState.colonization().earthSettlerPool.lastGrantYear,
        lastProjectionPhaseId: state.lastProjectionPhaseId,
        completedTransitionIds: [...state.completedTransitionIds],
        settlementTransitions: Object.fromEntries(Object.values(state.settlements)
          .map((settlement) => [settlement.id, state.venusTransitions[settlement.id]?.status ?? null])),
        historicalFacts: state.historicalFacts,
        settlementTags: Object.fromEntries(Object.values(state.settlements).map((settlement) =>
          [settlement.id, this.identity.tags(planetId, settlement.id).map((tag) => tag.id)])),
        timelineEntryIds: this.identity.timeline(planetId).map((entry) => entry.id) },
    };
  }
}

function mapGrowthPercent(percent: number | null): number | null {
  return percent === null ? null : percent / 100;
}
