import { Injectable, computed, effect, inject, untracked } from '@angular/core';
import type {
  CloudSettlementBuildProject, CloudSettlementBuoyancyChoice, CloudSettlementConfig,
  CloudSettlementOperatingState, CloudSettlementRecord,
  CloudSettlementFocus, InvestmentPresetId, ResourceStore, SettlementNameValidation,
  RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from '../simulation-command-boundary.service';
import { getCloudSettlementAltitudeKm } from './cloud-settlement-altitude';
import { validateSettlementName } from './settlement-name';
import { evaluateCloudSettlementStart } from './venus-cloud-settlement-start';
import { getCloudPassengerArrivalEstimate, getCloudSettlementProjectCompletionYear }
  from './venus-cloud-settlement-timing';
import { calculateCloudSettlementPowerUsage } from './venus-cloud-settlement-power';

export interface CloudSettlementStartRequest {
  readonly name: string;
  readonly siteId: string;
  readonly primaryFocus: CloudSettlementFocus;
  readonly settlers: number;
  readonly investmentPresetId: InvestmentPresetId;
}

export interface CloudSettlementStartEvaluation {
  readonly isValid: boolean;
  readonly reason: string | null;
  readonly componentCost: Readonly<ResourceStore>;
  readonly passengerSupportCost: Readonly<ResourceStore>;
  readonly totalCost: Readonly<ResourceStore>;
  readonly estimatedCompletionYear: number | null;
}

const ZERO_COST: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

@Injectable({ providedIn: 'root' })
export class VenusCloudSettlementService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  readonly settlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {})
    .filter((settlement): settlement is CloudSettlementRecord => settlement.kind === 'cloud'));
  readonly allSettlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {}));
  readonly projects = computed(() => Object.values(
    this.gameState.colonization().venus?.cloudSettlementProjects ?? {}));
  readonly powerUsage = computed(() => calculateCloudSettlementPowerUsage(this.settlements(),
    this.gameState.colonization().venus.cloudSettlementOperatingStates, this.config()));

  constructor() {
    effect(() => {
      const crisisFired = this.gameState.terraforming()['venus']?.firedPhaseEventIds
        .includes('venus_evt_cloud_settlement_buoyancy') ?? false;
      const cities = this.settlements();
      if (crisisFired) untracked(() => this.requireBuoyancyChoices(cities));
    });
  }

  config(): CloudSettlementConfig {
    const config = this.data.getColonizationPlanet('venus').cloudSettlements;
    if (!config) throw new Error('Venus cloud-settlement data missing');
    return config;
  }

  evaluateStart(request: CloudSettlementStartRequest): CloudSettlementStartEvaluation {
    const state = this.gameState.colonization();
    const contracts = this.data.getColonizationContractDefinitions();
    return evaluateCloudSettlementStart({
      paymentMultiplier: this.gameState.getMercuryPaymentMultiplier(),
      request, state, config: this.config(), shared: this.data.getColonizationShared(), contracts,
      cloudSites: contracts.cloudSites, components: this.config().componentIds
        .map(id => this.data.getMercuryComponent(id)),
      availableResources: this.gameState.mercuryAvailableResources(),
      completedTechs: this.gameState.completedTechs(), usedNames: this.usedNames(),
    });
  }

  start(request: CloudSettlementStartRequest): boolean {
    const expected = this.evaluateStart(request);
    if (!this.commandBoundary.synchronize()) return false;
    const evaluation = this.evaluateStart(request);
    if (!evaluation.isValid) return false;
    if (!expected.isValid || expected.componentCost.commonOre !== evaluation.componentCost.commonOre
      || expected.componentCost.rareMetals !== evaluation.componentCost.rareMetals
      || expected.componentCost.polarVolatiles !== evaluation.componentCost.polarVolatiles
      || expected.passengerSupportCost.commonOre !== evaluation.passengerSupportCost.commonOre
      || expected.passengerSupportCost.polarVolatiles !== evaluation.passengerSupportCost.polarVolatiles) return false;
    const year = this.gameState.gameYear();
    const validation = validateSettlementName(request.name, this.data.getColonizationShared().identity,
      this.usedNames());
    if (!validation.isValid) return false;
    const target = this.targetForRequest(request, validation.normalizedName, year);
    const project: CloudSettlementBuildProject = {
      id: target.projectId, name: target.name, siteId: target.siteId, primaryFocus: target.primaryFocus,
      settlersCommitted: request.settlers,
      investmentPresetId: request.investmentPresetId, investedMercuryResources: evaluation.componentCost,
      requiredComponentIds: this.config().componentIds, completedComponentIds: [], startedYear: year,
    };
    return this.gameState.startVenusCloudSettlementProject(project);
  }

  rename(settlementId: string, name: string): boolean {
    const validation = validateSettlementName(name, this.data.getColonizationShared().identity,
      this.usedNames(settlementId));
    if (!validation.isValid) return false;
    this.gameState.updateVenusCloudSettlement(settlementId, { name: validation.normalizedName });
    return true;
  }

  validateName(name: string): SettlementNameValidation {
    return validateSettlementName(name, this.data.getColonizationShared().identity, this.usedNames());
  }

  chooseBuoyancy(settlementId: string, choice: CloudSettlementBuoyancyChoice): boolean {
    const city = this.gameState.colonization().venus.settlements[settlementId];
    if (city?.kind !== 'cloud' ||
        this.gameState.colonization().venus.cloudSettlementOperatingStates[settlementId] !==
          'decision_required') return false;
    const cloudSettlementState = choice === 'active_lift' ? 'active_lift'
      : choice === 'descent' ? 'descent_planned' : 'submergence_planned';
    this.gameState.updateVenusCloudSettlement(settlementId, { cloudSettlementState });
    const flag = choice === 'active_lift' ? 'venus_cloud_settlement_active_lift_chosen'
      : choice === 'descent' ? 'venus_cloud_settlement_descent_chosen'
      : 'venus_cloud_settlement_submergence_chosen';
    this.gameState.setCrossPlanetFlag('venus', flag);
    return true;
  }

  altitudeKm(city: RegionalOrCloudSettlementRecord): number | null {
    if (city.kind !== 'cloud') return null;
    return getCloudSettlementAltitudeKm(city, this.gameState.gameYear(),
      this.gameState.terraforming()['venus'], this.config(),
      this.gameState.colonization().venus.cloudSettlementOperatingStates[city.id]);
  }

  projectCompletionYear(projectId: string): number | null {
    const colonization = this.gameState.colonization();
    const venusState = colonization.venus;
    const project = venusState.cloudSettlementProjects[projectId];
    if (!project) return null;
    const componentsDelivered = project.requiredComponentIds.length > 0 &&
      project.requiredComponentIds.every(id => project.completedComponentIds.includes(id));
    const flight = venusState.earthSettlerTransits.find(item =>
      item.target.kind === 'cloud_project' && item.target.projectId === projectId);
    if (componentsDelivered) {
      return flight ? Math.max(this.gameState.gameYear(), Math.ceil(flight.arrivalYear)) : null;
    }
    const passengerAllocation = colonization.earthSettlerPool.allocations.find(item =>
      item.target.kind === 'cloud_project' && item.target.projectId === projectId);
    if (!passengerAllocation) return null;
    const destination = this.data.getMercuryDestination('venus');
    if (!destination || !Number.isFinite(destination.transitYears) || destination.transitYears <= 0) return null;
    const componentArrivalYear = getCloudSettlementProjectCompletionYear(projectId, {
      year: this.gameState.gameYear(), month: this.gameState.simulationMonthOfYear(),
    }, this.gameState.mercuryBuildQueue(), this.gameState.mercuryComponentDeliveries(),
    destination.transitYears, this.gameState.mercuryFabricationSpeedMultiplier());
    if (componentArrivalYear === null) return null;
    const route = this.data.getColonizationShared().earthSettlerRoutes
      .find(item => item.destinationPlanetId === 'venus');
    if (!route) return null;
    const fusionReady = this.data.getTransportUnlockNodeIds('fusion')
      .some(id => this.gameState.completedTechs().includes(id));
    return getCloudPassengerArrivalEstimate(componentArrivalYear, route, fusionReady);
  }

  private targetForRequest(request: CloudSettlementStartRequest, name: string, year: number) {
    const id = this.uniqueId(year);
    return { kind: 'cloud_project' as const, planetId: 'venus' as const,
      projectId: id, settlementId: id, name, siteId: request.siteId,
      primaryFocus: request.primaryFocus, investmentPresetId: request.investmentPresetId };
  }

  private requireBuoyancyChoices(cities: readonly CloudSettlementRecord[]): void {
    const operatingStates = this.gameState.colonization().venus.cloudSettlementOperatingStates;
    cities.filter((city) => operatingStates[city.id] === 'natural_buoyancy')
      .forEach((city) => this.gameState.updateVenusCloudSettlement(city.id,
        { cloudSettlementState: 'decision_required' }));
  }

  private usedNames(exceptId?: string): string[] {
    return [...this.allSettlements(), ...this.projects()]
      .filter((item) => item.id !== exceptId).map((item) => item.name);
  }

  private uniqueId(year: number): string {
    const base = `venus-cloud-${year}`;
    const used = new Set([...this.allSettlements(), ...this.projects()].map((item) => item.id));
    let suffix = 1;
    let candidate = base;
    while (used.has(candidate)) candidate = `${base}-${suffix++}`;
    return candidate;
  }
}
