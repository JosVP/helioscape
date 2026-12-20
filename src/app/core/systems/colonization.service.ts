import { Injectable, effect, inject, untracked } from '@angular/core';
import type { ColonizationActionEvaluation, ColonizationPlanetId,
  DevelopmentRequest, FoundingRequest, OrdinarySettlementEnvironment, SettlementFocus } from '@app/core/models';
import type { SecondaryFocusCommandEvaluation } from '../models/colonization-population-cost.model';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { blocked, valid } from './colonization/colonization-action-evaluation';
import { canAffordResources, getFoundingEconomy } from './colonization/colonization-economy';
import { getCommitmentProgress } from './colonization/colonization-growth';
import { emitColonizationEvent } from './colonization/colonization-event-dispatch';
import { validateSettlementName } from './colonization/settlement-name';
import { getColonizationInvestmentPreset, getCurrentColonizationProjection } from './colonization/colonization-service-lookups';
import { evaluateColonizationUnlock, type ColonizationUnlockEvaluation } from './colonization/colonization-unlock';
import { processColonizationYear, reconcileColonizationUnlocks } from './colonization/colonization-year-processor';
import { getCurrentOrdinaryRegionEligibility } from './colonization/colonization-current-reach';
import { transportClaims } from './colonization/settler-transport-target';
import { getColonizationSettlementRegionId } from './colonization/colonization-settlement-read';
import type { VenusLandingEligibility } from './colonization/colonization-venus-landing';
import { readVenusLandingEligibility } from './colonization/colonization-venus-landing-read';
import { evaluateTerminatorRouteSafety } from './colonization/colonization-terminator-route-safety';
import type { TerminatorRouteSafetyResult } from './colonization/colonization-terminator-route-safety';
import type { RegionReachGraph } from '../models/colonization-reach.model';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';
import { ColonizationFundedCommandService } from './colonization-funded-command.service';
import { deriveOceanRegionGeography, getOceanGeographyInput } from './colonization/colonization-ocean-geography';
@Injectable({ providedIn: 'root' })
export class ColonizationService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly debug = inject(DebugService);
  private readonly eventBus = inject(EventBusService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);
  private readonly fundedCommands = inject(ColonizationFundedCommandService);
  constructor() {
    this.coordinator.registerYearProcessor({
      id: 'colonization',
      order: SimulationYearOrder.Colonization,
      processYear: (year) => processColonizationYear(this.gameState, this.data, this.debug,
        this.eventBus, year, this.gameState.terraforming(), this.gameState.europaState(),
        this.gameState.completedTechs()),
    });
    effect(() => {
      const year = this.gameState.gameYear(), terraforming = this.gameState.terraforming(),
        europa = this.gameState.europaState();
      const completedTechs = this.gameState.completedTechs();
      untracked(() => reconcileColonizationUnlocks(this.gameState, this.data, this.debug, this.eventBus,
        year, terraforming, europa, completedTechs));
    });
  }
  getUnlockEvaluation(planetId: ColonizationPlanetId,
    year = this.gameState.gameYear()): ColonizationUnlockEvaluation {
    return evaluateColonizationUnlock(this.data.getColonizationPlanet(planetId), { year,
      terraforming: this.gameState.terraforming()[planetId], europa: this.gameState.europaState(),
      completedTechs: this.gameState.completedTechs() }, this.debug.enableColonization());
  }
  getCommitmentProgress(commitmentId: string, year = this.gameState.gameYear()): number | null {
    const commitment = [this.gameState.colonization().mars, this.gameState.colonization().venus]
      .flatMap((planet) => planet.commitments).find((item) => item.id === commitmentId);
    return commitment ? getCommitmentProgress(commitment, year) : null;
  }

  getVenusLandingEligibility(regionId: string,
    environment: OrdinarySettlementEnvironment): VenusLandingEligibility {
    return readVenusLandingEligibility(this.data, this.gameState, regionId, environment);
  }
  getTerminatorRouteSafety(): TerminatorRouteSafetyResult {
    const geography = this.data.getColonizationPocGeography('venus');
    const terraforming = this.gameState.terraforming()['venus'];
    const terminator = this.data.getColonizationContractDefinitions().terminator ?? null;
    return evaluateTerminatorRouteSafety({
      project: terminator,
      visuals: geography.venusVisuals ?? null,
      regionBoundaries: geography.boundaries,
      terraforming,
      europaImpacted: this.gameState.europaState().impacted,
      mirrorsOperational: terraforming?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false,
      phases: this.data.getTerraformingPlanet('venus').phases,
    });
  }
  evaluateFounding(request: FoundingRequest): ColonizationActionEvaluation {
    const state = this.gameState.colonization()[request.planetId];
    const definition = this.data.getColonizationPlanet(request.planetId);
    const geography = this.data.getColonizationPocGeography(request.planetId);
    const preset = getColonizationInvestmentPreset(this.data, request.investmentPresetId);
    const region = definition.regions.find((item) => item.id === request.regionId);
    const geographyRegion = geography.regions.find((item) => item.id === request.regionId);
    const settlementType = request.environment === 'underwater' ? 'marine' : 'surface';
    if (!preset) return blocked('invalid_investment_preset');
    if (!region) return blocked('unknown_region');
    const terraforming = this.gameState.terraforming()[request.planetId];
    const ocean = getOceanGeographyInput(this.data, request.planetId, terraforming,
      { planets: this.gameState.planets(), venusImpactComplete: this.gameState.europaState().impacted });
    const water = deriveOceanRegionGeography(ocean, region.id);
    const economy = getFoundingEconomy(region, state,
      this.data.getColonizationShared(), preset,
      getCurrentColonizationProjection(this.data, terraforming,
        request.planetId, region.id, ocean), geographyRegion?.neighborRegionIds);
    if (!state.isUnlocked) return blocked('colonization_locked', economy, definition.lockedReason);
    const actualEnvironment = water.state === 'submerged' ? 'underwater'
      : water.state === 'coastal' ? 'coastal' : 'surface';
    const dryCoastalSite = actualEnvironment === 'coastal' && request.environment === 'surface';
    if (actualEnvironment !== request.environment && !dryCoastalSite ||
      request.environment !== 'underwater' && !water.safeFromFutureFlooding) {
      return blocked('settlement_type_locked', economy, 'This site is underwater or could flood as the ocean grows.');
    }
    if (request.planetId === 'venus') {
      const landing = this.getVenusLandingEligibility(request.regionId, request.environment);
      if (landing.status !== 'eligible') return blocked('settlement_type_locked', economy, landing.reason);
    }
    if (!state.unlockedSettlementTypes.includes(settlementType)) {
      return blocked('settlement_type_locked', economy);
    }
    const regionTaken = Object.values(state.settlements).some((item) =>
      getColonizationSettlementRegionId(item) === request.regionId) ||
      state.commitments.some((item) => item.kind === 'founding' &&
        item.regionId === request.regionId);
    if (regionTaken) return blocked('region_occupied', economy);
    if (region) {
      const graph: RegionReachGraph = {
        planetId: geography.planetId,
        regions: geography.regions,
      };
      const reach = getCurrentOrdinaryRegionEligibility(graph, state, region.id, undefined,
        transportClaims(this.gameState.colonization(), request.planetId));
      if (!reach.eligible) {
        if (reach.reason === 'unreachable') return blocked('region_unreachable', economy);
        if (reach.reason === 'pending_network_root') return blocked('pending_network_root', economy);
        if (reach.reason === 'occupied' || reach.reason === 'reserved') return blocked('region_occupied', economy);
        if (reach.reason === 'unknown_target') return blocked('unknown_region', economy);
        if (reach.reason === 'environment_ineligible') {
          return blocked('settlement_type_locked', economy, reach.environmentReason);
        }
        return blocked('settlement_type_locked', economy);
      }
    }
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
    const tuning = this.data.getColonizationShared();
    if (!Number.isInteger(request.settlers) || request.settlers < tuning.minimumFoundingSettlers ||
        request.settlers % tuning.settlerStep !== 0) {
      return blocked('invalid_settlers', economy);
    }
    const pool = this.gameState.colonization().earthSettlerPool;
    if (request.settlers > pool.availableSettlers) return blocked('insufficient_settlers', economy);
    const target = getFoundingTransportTarget(request);
    const quote = this.gameState.quoteSettlerTransport(target, request.settlers);
    if (!quote) return blocked('funding_unavailable', economy);
    const fundedEconomy = { ...economy, mercuryCost: quote, baseMercuryCost: quote, durationYears: 0, isAdjacent: false };
    return canAffordResources(this.gameState.mercuryAvailableResources(), quote)
      ? valid(fundedEconomy) : blocked('insufficient_mercury_resources', fundedEconomy);
  }
  startFounding(request: FoundingRequest): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    const evaluation = this.evaluateFounding(request);
    if (!evaluation.isValid) return false;
    const target = getFoundingTransportTarget(request);
    return this.gameState.reserveSettlerTransport(target.projectId, target, request.settlers, evaluation.mercuryCost);
  }
  evaluateDevelopment(request: DevelopmentRequest): ColonizationActionEvaluation {
    return this.fundedCommands.evaluateDevelopment(request);
  }
  startDevelopment(request: DevelopmentRequest): boolean {
    return this.fundedCommands.startDevelopment(request);
  }

  evaluateSecondaryFocusActivation(planetId: ColonizationPlanetId, settlementId: string,
    focus: SettlementFocus): SecondaryFocusCommandEvaluation {
    return this.fundedCommands.evaluateSecondaryFocusActivation(planetId, settlementId, focus);
  }

  activateSecondaryFocus(planetId: ColonizationPlanetId, settlementId: string,
    focus: SettlementFocus): boolean {
    return this.fundedCommands.activateSecondaryFocus(planetId, settlementId, focus);
  }
}

function getFoundingTransportTarget(request: FoundingRequest) { return {
  kind: 'ordinary_founding' as const, planetId: request.planetId, projectId: `founding:${request.settlementId}`,
  settlementId: request.settlementId, settlementName: request.settlementName, regionId: request.regionId,
  environment: request.environment, primaryFocus: request.primaryFocus,
  investmentPresetId: request.investmentPresetId }; }
