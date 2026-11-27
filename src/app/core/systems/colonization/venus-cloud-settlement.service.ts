import { Injectable, computed, effect, inject, untracked } from '@angular/core';
import type {
  CloudSettlementBuildProject, CloudSettlementBuoyancyChoice, CloudSettlementConfig, CloudSettlementPowerUsage,
  InvestmentPresetId, MercuryQueueEntry, ResourceStore, SettlementNameValidation, SettlementState,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { canAffordResources } from './colonization-economy';
import { getCloudSettlementAltitudeKm } from './cloud-settlement-altitude';
import { validateSettlementName } from './settlement-name';
import { getCloudSettlementFabricationYears, getCloudSettlementProjectCompletionYear,
  getRemainingFabricationYears } from './venus-cloud-settlement-timing';

export interface CloudSettlementStartRequest {
  readonly name: string;
  readonly settlers: number;
  readonly investmentPresetId: InvestmentPresetId;
}

export interface CloudSettlementStartEvaluation {
  readonly isValid: boolean;
  readonly reason: string | null;
  readonly totalCost: Readonly<ResourceStore>;
  readonly estimatedCompletionYear: number | null;
}

const ZERO_COST: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

@Injectable({ providedIn: 'root' })
export class VenusCloudSettlementService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly settlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {})
    .filter((settlement) => settlement.type === 'cloud'));
  readonly allSettlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {}));
  readonly projects = computed(() => Object.values(
    this.gameState.colonization().venus?.cloudSettlementProjects ?? {}));
  readonly powerUsage = computed(() => calculateCloudSettlementPowerUsage(this.settlements(), this.config()));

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
    const state = this.gameState.colonization().venus;
    const tuning = this.data.getColonizationShared();
    const preset = tuning.investmentPresets.find((item) => item.id === request.investmentPresetId);
    if (!state.isUnlocked || !state.unlockedSettlementTypes.includes('cloud')) {
      return invalidStart('Cloud-settlement window is not open.');
    }
    if (this.allSettlements().length + this.projects().length >= this.config().maximumSettlements) {
      return invalidStart(`Maximum of ${this.config().maximumSettlements} major sky settlements reached.`);
    }
    if (!preset) return invalidStart('Unknown investment preset.');
    if (!Number.isInteger(request.settlers) || request.settlers < tuning.minimumFoundingSettlers ||
        request.settlers > state.availableSettlers) {
      return invalidStart('Choose an available valid settler allocation.');
    }
    const name = this.validateName(request.name);
    if (!name.isValid) return invalidStart(name.reason ?? 'Choose a valid settlement name.');
    const components = this.config().componentIds.map((id) => this.data.getMercuryComponent(id));
    if (components.some((component) => component === undefined)) {
      return invalidStart('Cloud-settlement component data is incomplete.');
    }
    const totalCost = components.reduce((cost, component) => addCosts(cost, component?.cost ?? ZERO_COST),
      preset.mercuryCost);
    const estimatedCompletionYear = this.gameState.gameYear() +
      getRemainingFabricationYears(this.gameState.mercuryBuildQueue()) +
      components.reduce((years, component) => years + getCloudSettlementFabricationYears(
        component?.buildTimeYears ?? 0, preset.durationMultiplier), 0) +
      (this.data.getMercuryDestination('venus')?.transitYears ?? 0);
    return canAffordResources(this.gameState.mercuryAvailableResources(), totalCost)
      ? { isValid: true, reason: null, totalCost, estimatedCompletionYear }
      : { isValid: false, reason: 'Mercury lacks required settlement materials.', totalCost,
        estimatedCompletionYear };
  }

  start(request: CloudSettlementStartRequest): boolean {
    const evaluation = this.evaluateStart(request);
    if (!evaluation.isValid) return false;
    const preset = this.data.getColonizationShared().investmentPresets
      .find((item) => item.id === request.investmentPresetId);
    if (!preset) return false;
    const year = this.gameState.gameYear();
    const projectId = this.uniqueId(year);
    const config = this.config();
    const project: CloudSettlementBuildProject = {
      id: projectId, name: validateSettlementName(request.name,
        this.data.getColonizationShared().identity).normalizedName,
      settlersCommitted: request.settlers,
      investmentPresetId: request.investmentPresetId, investedMercuryResources: evaluation.totalCost,
      requiredComponentIds: config.componentIds, completedComponentIds: [], startedYear: year,
    };
    const entries = config.componentIds.map((componentId): MercuryQueueEntry => {
      const component = this.data.getMercuryComponent(componentId);
      return { componentId, targetPlanet: 'venus', progressYears: 0,
        totalYears: getCloudSettlementFabricationYears(component?.buildTimeYears ?? 0,
          preset.durationMultiplier), projectId };
    });
    return this.gameState.startVenusCloudSettlementProject(project, entries, evaluation.totalCost);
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
    if (city?.type !== 'cloud' || city.cloudSettlementState !== 'decision_required') return false;
    const cloudSettlementState = choice === 'active_lift' ? 'active_lift'
      : choice === 'descent' ? 'descent_planned' : 'submergence_planned';
    this.gameState.updateVenusCloudSettlement(settlementId, { cloudSettlementState });
    const flag = choice === 'active_lift' ? 'venus_cloud_settlement_active_lift_chosen'
      : choice === 'descent' ? 'venus_cloud_settlement_descent_chosen'
      : 'venus_cloud_settlement_submergence_chosen';
    this.gameState.setCrossPlanetFlag('venus', flag);
    return true;
  }

  altitudeKm(city: SettlementState): number {
    return getCloudSettlementAltitudeKm(city, this.gameState.gameYear(),
      this.gameState.terraforming()['venus'], this.config());
  }

  projectCompletionYear(projectId: string): number | null {
    return getCloudSettlementProjectCompletionYear(projectId, this.gameState.gameYear(),
      this.gameState.mercuryBuildQueue(), this.gameState.mercuryComponentDeliveries(),
      this.data.getMercuryDestination('venus')?.transitYears ?? 0);
  }

  private requireBuoyancyChoices(cities: readonly SettlementState[]): void {
    cities.filter((city) => city.cloudSettlementState === 'natural_buoyancy')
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

function invalidStart(reason: string): CloudSettlementStartEvaluation {
  return { isValid: false, reason, totalCost: ZERO_COST, estimatedCompletionYear: null };
}

export function calculateCloudSettlementPowerUsage(cities: readonly SettlementState[],
  config: CloudSettlementConfig): CloudSettlementPowerUsage {
  const operational = cities.filter((city) => city.cloudSettlementState !== 'lost');
  const activeLiftCount = operational.filter((city) => city.cloudSettlementState === 'active_lift').length;
  const lifeSupportGw = operational.length * config.power.lifeSupportGw;
  const activeLiftGw = activeLiftCount * config.power.activeLiftGw;
  return { settlementCount: operational.length, lifeSupportGw, activeLiftGw,
    totalGw: lifeSupportGw + activeLiftGw };
}

function addCosts(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: left.commonOre + right.commonOre,
    rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles };
}
