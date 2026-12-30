import { Injectable, inject } from '@angular/core';
import type {
  ColonizationActionEvaluation, ColonizationPopulationCostQuote, ColonizationPlanetId,
  DevelopmentRequest, SettlementFocus,
} from '@app/core/models';
import type { SecondaryFocusCommandEvaluation } from '../models/colonization-population-cost.model';
import { DataService } from '../services/data.service';
import { GameStateService } from '../services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { blocked } from './colonization/colonization-action-evaluation';
import { canAffordResources } from './colonization/colonization-economy';
import { getCurrentColonizationProjection } from './colonization/colonization-service-lookups';
import { getSecondaryFocusEligibility } from './colonization/colonization-secondary-focus';
import { getCurrentSettlementTier } from './colonization/colonization-current-tier';
import { getOceanGeographyInput } from './colonization/colonization-ocean-geography';
import {
  getSecondaryActivationBenchmark, quoteColonyPopulationCost,
} from './colonization/colonization-population-cost';

@Injectable({ providedIn: 'root' })
export class ColonizationFundedCommandService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  evaluateDevelopment(_request: DevelopmentRequest): ColonizationActionEvaluation {
    return blocked('settlers_require_transport');
  }

  startDevelopment(_request: DevelopmentRequest): boolean {
    return false;
  }

  evaluateSecondaryFocusActivation(planetId: ColonizationPlanetId, settlementId: string,
    focus: SettlementFocus): SecondaryFocusCommandEvaluation {
    const state = this.gameState.colonization()[planetId];
    const settlement = state.settlements[settlementId];
    if (!settlement || settlement.kind !== 'ordinary') {
      return { status: 'rejected', reason: 'unknown_settlement', quote: null };
    }
    if (!state.isUnlocked) return { status: 'rejected', reason: 'colonization_locked', quote: null };
    const terraforming = this.gameState.terraforming()[planetId];
    const ocean = getOceanGeographyInput(this.data, planetId, terraforming,
      { planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted });
    const projection = getCurrentColonizationProjection(this.data, terraforming, planetId, settlement.regionId, ocean);
    const regionSize = this.data.getColonizationMockRegionSize(planetId, settlement.regionId);
    if (!projection || !regionSize) return { status: 'rejected', reason: 'region_size', quote: null };
    const query = { settlement, focus, habitabilityStars: projection.habitabilityStars,
      mineralsStars: projection.mineralsStars, regionSize,
      populationTuning: this.data.getColonizationPopulationTuning(),
      economyTuning: this.data.getColonizationEconomyTuning(), fundingConfirmed: true };
    const eligibility = getSecondaryFocusEligibility(query);
    if (eligibility.status !== 'eligible') {
      return { status: 'rejected', reason: eligibility.reason, quote: null };
    }
    const tier = getCurrentSettlementTier(settlement, this.data.getColonizationPlanet(planetId),
      terraforming, this.data, ocean);
    if (!tier || tier.status !== 'ready') return { status: 'rejected', reason: 'funding_unavailable', quote: null };
    const contracts = this.data.getColonizationContractDefinitions();
    const cost = quoteColonyPopulationCost({ kind: 'secondary_activation',
      residentCount: getSecondaryActivationBenchmark(settlement.population), settlementTier: tier.tier,
      localReserves: state.reserves, supportTuning: contracts.foundingSupport,
      importConversions: contracts.importConversions,
      fusionDrivesUnlocked: this.gameState.completedTechs().includes('earth_fusion_drives') },
    this.gameState.getMercuryPaymentMultiplier());
    if (cost.status !== 'ready') return { status: 'rejected', reason: 'funding_unavailable', quote: null };
    if (!canAffordResources(this.gameState.mercuryAvailableResources(), cost.mercuryCost)) {
      return { status: 'rejected', reason: 'insufficient_mercury_resources', quote: cost };
    }
    return { status: 'ready', quote: cost };
  }

  activateSecondaryFocus(planetId: ColonizationPlanetId, settlementId: string,
    focus: SettlementFocus): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    const evaluation = this.evaluateSecondaryFocusActivation(planetId, settlementId, focus);
    return evaluation.status === 'ready'
      && this.gameState.commitSecondaryFocusActivation(planetId, settlementId, focus,
        evaluation.quote, this.gameState.gameYear());
  }
}
