import { Injectable, computed, effect, inject, untracked } from '@angular/core';
import type {
  CloudCityBuildProject, CloudCityBuoyancyChoice, CloudCityConfig, CloudCityPowerUsage,
  InvestmentPresetId, MercuryQueueEntry, ResourceStore, SettlementState,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { canAffordResources } from './colonization-economy';
import { getCloudCityAltitudeKm } from './cloud-city-altitude';

export interface CloudCityStartRequest {
  readonly name: string;
  readonly settlers: number;
  readonly investmentPresetId: InvestmentPresetId;
}

export interface CloudCityStartEvaluation {
  readonly isValid: boolean;
  readonly reason: string | null;
  readonly totalCost: Readonly<ResourceStore>;
}

const ZERO_COST: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

@Injectable({ providedIn: 'root' })
export class VenusCloudCityService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly cities = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {})
    .filter((settlement) => settlement.type === 'cloud'));
  readonly allSettlements = computed(() => Object.values(
    this.gameState.colonization().venus?.settlements ?? {}));
  readonly projects = computed(() => Object.values(
    this.gameState.colonization().venus?.cloudCityProjects ?? {}));
  readonly powerUsage = computed(() => calculateCloudCityPowerUsage(this.cities(), this.config()));

  constructor() {
    effect(() => {
      const crisisFired = this.gameState.terraforming()['venus']?.firedPhaseEventIds
        .includes('venus_evt_sky_city_buoyancy') ?? false;
      const cities = this.cities();
      if (crisisFired) untracked(() => this.requireBuoyancyChoices(cities));
    });
  }

  config(): CloudCityConfig {
    const config = this.data.getColonizationPlanet('venus').cloudCities;
    if (!config) throw new Error('Venus cloud-city data missing');
    return config;
  }

  evaluateStart(request: CloudCityStartRequest): CloudCityStartEvaluation {
    const state = this.gameState.colonization().venus;
    const tuning = this.data.getColonizationShared();
    const preset = tuning.investmentPresets.find((item) => item.id === request.investmentPresetId);
    if (!state.isUnlocked || !state.unlockedSettlementTypes.includes('cloud')) {
      return { isValid: false, reason: 'Cloud-city window is not open.', totalCost: ZERO_COST };
    }
    if (this.allSettlements().length + this.projects().length >= this.config().maximumCities) {
      return { isValid: false,
        reason: `Maximum of ${this.config().maximumCities} major cloud cities reached.`,
        totalCost: ZERO_COST };
    }
    if (!preset) return { isValid: false, reason: 'Unknown investment preset.', totalCost: ZERO_COST };
    if (!Number.isInteger(request.settlers) || request.settlers < tuning.minimumFoundingSettlers ||
        request.settlers > state.availableSettlers) {
      return { isValid: false, reason: 'Choose an available valid settler allocation.', totalCost: ZERO_COST };
    }
    if (request.name.trim().length < 2 || this.isNameUsed(request.name)) {
      return { isValid: false, reason: 'Choose a unique city name.', totalCost: ZERO_COST };
    }
    const components = this.config().componentIds.map((id) => this.data.getMercuryComponent(id));
    if (components.some((component) => component === undefined)) {
      return { isValid: false, reason: 'Cloud-city component data is incomplete.', totalCost: ZERO_COST };
    }
    const totalCost = components.reduce((cost, component) => addCosts(cost, component?.cost ?? ZERO_COST),
      preset.mercuryCost);
    return canAffordResources(this.gameState.mercuryAvailableResources(), totalCost)
      ? { isValid: true, reason: null, totalCost }
      : { isValid: false, reason: 'Mercury lacks required city materials.', totalCost };
  }

  start(request: CloudCityStartRequest): boolean {
    const evaluation = this.evaluateStart(request);
    if (!evaluation.isValid) return false;
    const year = this.gameState.gameYear();
    const projectId = this.uniqueId(request.name, year);
    const config = this.config();
    const project: CloudCityBuildProject = {
      id: projectId, name: request.name.trim(), settlersCommitted: request.settlers,
      investmentPresetId: request.investmentPresetId, investedMercuryResources: evaluation.totalCost,
      requiredComponentIds: config.componentIds, completedComponentIds: [], startedYear: year,
    };
    const entries = config.componentIds.map((componentId): MercuryQueueEntry => {
      const component = this.data.getMercuryComponent(componentId);
      const transit = this.data.getMercuryDestination('venus')?.transitYears ?? 0;
      return { componentId, targetPlanet: 'venus', progressYears: 0,
        totalYears: (component?.buildTimeYears ?? 0) + transit, projectId };
    });
    return this.gameState.startVenusCloudCityProject(project, entries, evaluation.totalCost);
  }

  rename(settlementId: string, name: string): boolean {
    const clean = name.trim();
    if (clean.length < 2 || this.isNameUsed(clean, settlementId)) return false;
    this.gameState.updateVenusCloudCity(settlementId, { name: clean });
    return true;
  }

  chooseBuoyancy(settlementId: string, choice: CloudCityBuoyancyChoice): boolean {
    const city = this.gameState.colonization().venus.settlements[settlementId];
    if (city?.type !== 'cloud' || city.cloudCityState !== 'decision_required') return false;
    const cloudCityState = choice === 'active_lift' ? 'active_lift'
      : choice === 'descent' ? 'descent_planned' : 'submergence_planned';
    this.gameState.updateVenusCloudCity(settlementId, { cloudCityState });
    const flag = choice === 'active_lift' ? 'venus_sky_city_active_lift_chosen'
      : choice === 'descent' ? 'venus_sky_city_descent_chosen'
      : 'venus_sky_city_submergence_chosen';
    this.gameState.setCrossPlanetFlag('venus', flag);
    return true;
  }

  altitudeKm(city: SettlementState): number {
    return getCloudCityAltitudeKm(city, this.gameState.gameYear(),
      this.gameState.terraforming()['venus'], this.config());
  }

  identityTags(city: SettlementState): readonly string[] {
    const largest = this.allSettlements().reduce<SettlementState | null>((current, candidate) =>
      !current || candidate.population > current.population ? candidate : current, null);
    return largest?.id === city.id && !city.identityTags.includes('largest_venusian_city')
      ? [...city.identityTags, 'largest_venusian_city'] : city.identityTags;
  }

  private requireBuoyancyChoices(cities: readonly SettlementState[]): void {
    cities.filter((city) => city.cloudCityState === 'natural_buoyancy')
      .forEach((city) => this.gameState.updateVenusCloudCity(city.id,
        { cloudCityState: 'decision_required' }));
  }

  private isNameUsed(name: string, exceptId?: string): boolean {
    const normalized = name.trim().toLocaleLowerCase();
    return [...this.allSettlements(), ...this.projects()].some((item) =>
      item.id !== exceptId && item.name.toLocaleLowerCase() === normalized);
  }

  private uniqueId(name: string, year: number): string {
    const slug = name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const base = `venus-cloud-${slug}-${year}`;
    const used = new Set([...this.cities(), ...this.projects()].map((item) => item.id));
    let suffix = 1;
    let candidate = base;
    while (used.has(candidate)) candidate = `${base}-${suffix++}`;
    return candidate;
  }
}

export function calculateCloudCityPowerUsage(cities: readonly SettlementState[],
  config: CloudCityConfig): CloudCityPowerUsage {
  const operational = cities.filter((city) => city.cloudCityState !== 'lost');
  const activeLiftCount = operational.filter((city) => city.cloudCityState === 'active_lift').length;
  const lifeSupportGw = operational.length * config.power.lifeSupportGw;
  const activeLiftGw = activeLiftCount * config.power.activeLiftGw;
  return { cityCount: operational.length, lifeSupportGw, activeLiftGw,
    totalGw: lifeSupportGw + activeLiftGw };
}

function addCosts(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: left.commonOre + right.commonOre,
    rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles };
}
