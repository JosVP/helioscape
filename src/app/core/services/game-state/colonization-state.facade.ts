import type {
  CloudSettlementBuildProject, CloudSettlementOperatingState, ColonizationCommitment, ColonizationState,
  ColonizationPlanetId, MercuryComponentDelivery,
  VenusSettlementTransitionState, CultureEventEntry,
} from '@app/core/models';
import type { ColonizationPopulationCostQuote } from '../../models/colonization-population-cost.model';
import type { ColonizationAnnualEconomyResult } from '../../models/colonization-annual-economy.model';
import type { ColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import type { DataService } from '../data.service';
import {
  createInitialColonization,
  setSettlementPopulation, syncPlanetPopulations,
} from './colonization-state.reducer';
import {
  completeCloudSettlementComponent, updateCloudSettlement,
} from './cloud-settlement-state.reducer';
import type { CompleteCloudSettlementComponentResult } from './cloud-settlement-state.reducer';
import { commitVenusTransition, planVenusTransition } from './venus-transition-state.reducer';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { INITIAL_YEAR } from './game-state.defaults';
import { applyColonizationAnnualSettlement } from './colonization-annual-settlement.reducer';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { SettlerTransportStateFacade } from './settler-transport-state.facade';
import { getVenusTransitionExecutionReasons } from '../../systems/colonization/venus-transition-execution-policy';
import { isSimulationDateDue } from '../../systems/simulation-month-date';
import type { SimulationMonthDate } from '../../systems/simulation-month-date';
import { startCloudSettlementTransaction } from './cloud-settlement-state.transaction';
import { enqueueCultureOccurrence } from './culture-queue.reducer';
import { resolveColonizationAnnualMilestones } from './colonization-annual-milestone.reducer';
import { completeTerminatorConstructionComponent } from '../../systems/colonization/colonization-terminator-project';
import { addResearchArcFinding } from './research-state.reducer';
import { getOutpostLifeFindings } from './outpost-life-findings';

/** Focused mutation facade for authoritative colonization and aggregate population state. */
export abstract class ColonizationStateFacade extends SettlerTransportStateFacade {
  protected constructor(data: DataService) { super(data); }

  protected createInitialColonizationState(): ColonizationState {
    return createInitialColonization(this.data.getAllColonizationPlanets(), INITIAL_YEAR);
  }

  setColonizationState(state: ColonizationState): void {
    this._colonization.set(state);
    this._planets.update((planets) => syncPlanetPopulations(planets, state));
  }

  recordColonizationWithCulture(state: ColonizationState, entries: readonly CultureEventEntry[]): void {
    let queue = this._cultureEventQueue();
    for (const entry of entries) queue = enqueueCultureOccurrence(queue, this._cultureEventHistory(), entry);
    this.setColonizationState(state);
    this._cultureEventQueue.set(queue);
  }

  commitColonizationAction(commitment: ColonizationCommitment,
    expectedPopulationCost?: ColonizationPopulationCostQuote): boolean {
    void commitment;
    void expectedPopulationCost;
    return false;
  }

  commitColonizationAnnualSettlement(input: ColonizationAnnualInput,
    result: ColonizationAnnualEconomyResult): boolean {
    const state = this._colonization();
    const resources = this._mercuryResources();
    const available = this.mercuryAvailableResources();
    if (input.basisState !== state || input.basisResources !== resources
      || input.basisAvailableResources !== available
      || state.mars.lastSimulatedYear >= input.query.year
      || state.venus.lastSimulatedYear >= input.query.year) return false;
    const canonical = buildColonizationAnnualInput(state, input.query.year, this.data,
      this._terraforming(), resources, available, this._completedTechs().includes('earth_fusion_drives'),
      { planets: this._planets(), venusImpactComplete: this._europaState().impacted });
    if (!canonical) return false;
    const applied = applyColonizationAnnualSettlement(state, resources, available, canonical, result);
    if (!applied.applied) return false;
    const milestones = resolveColonizationAnnualMilestones({
      state: applied.colonization, year: input.query.year, data: this.data,
      terraforming: this._terraforming(), bioComposer: this._bioComposer(),
      queuedEvents: this._cultureEventQueue(), eventHistory: this._cultureEventHistory(),
      europaImpacted: this._europaState().impacted,
      europaHarvestStartedYear: this._jovianExportNetworks().europa.activationYear,
      oceanWorld: { planets: this._planets(), venusImpactComplete: this._europaState().impacted },
    });
    this._mercuryResources.set(applied.resources);
    this.recordColonizationWithCulture(milestones.state, milestones.entries);
    for (const finding of getOutpostLifeFindings(milestones.entries, this.data)) {
      this._arcLog.update(log => addResearchArcFinding(log, finding));
      if (finding.findingId === 'europa_native_life') {
        this._europaState.update(europa => ({ ...europa, lifeConfirmed: true }));
      }
    }
    const mars = result.status === 'ready'
      ? result.planets.find(planet => planet.planetId === 'mars') : undefined;
    const venus = result.status === 'ready'
      ? result.planets.find(planet => planet.planetId === 'venus') : undefined;
    if (!mars || !venus) throw new Error('Committed annual import settlement is missing a planet invoice');
    this.recordAnnualMercuryImports(input.query.year,
      { mars: mars.payment, venus: venus.payment },
      { mars: mars.imported, venus: venus.imported },
      { mars: mars.unmet, venus: venus.unmet });
    return true;
  }

  setColonizationSettlementPopulation(planetId: ColonizationPlanetId,
    settlementId: string, population: number): boolean {
    const current = this._colonization();
    const settlement = current[planetId].settlements[settlementId];
    const cloudHardCapacity = settlement?.kind === 'cloud'
      ? this.data.getColonizationPlanet(planetId).cloudSettlements?.population.hardCapacity ?? null
      : null;
    const state = setSettlementPopulation(current, planetId, settlementId, population, cloudHardCapacity);
    if (state === current) return false;
    this.setColonizationState(state);
    return true;
  }

  startVenusCloudSettlementProject(project: CloudSettlementBuildProject): boolean {
    const config = this.data.getColonizationPlanet('venus').cloudSettlements;
    if (!config) return false;
    const contracts = this.data.getColonizationContractDefinitions();
    const components = config.componentIds.map(id => this.data.getMercuryComponent(id));
    const result = startCloudSettlementTransaction({
      state: this._colonization(), resources: this._mercuryResources(),
      availableResources: this.mercuryAvailableResources(), queue: this._mercuryBuildQueue(),
      project, config, shared: this.data.getColonizationShared(), contracts,
      cloudSites: contracts.cloudSites, data: this.data, terraforming: this._terraforming(),
      europaImpacted: this._europaState().impacted,
      components, completedTechs: this._completedTechs(), year: this.gameYear(),
    });
    if (!result.started) return false;
    this.setColonizationState(result.state);
    this._mercuryResources.set(result.resources);
    this._mercuryBuildQueue.set(result.queue);
    this.recordAnnualMercurySink(project.startedYear, 'oneTimePurchases', result.projectCost);
    return true;
  }

  completeVenusCloudSettlementComponent(delivery: MercuryComponentDelivery, date: SimulationMonthDate):
  CompleteCloudSettlementComponentResult {
    const current = this._mercuryComponentDeliveries();
    const owned = current.find(item => sameComponentDelivery(item, delivery));
    if (!delivery.projectId || delivery.projectKind !== 'cloud_settlement'
      || delivery.targetPlanet !== 'venus' || !owned ||
        !isSimulationDateDue({ year: delivery.arrivalYear, month: delivery.arrivalMonth }, date)) {
      return { state: this._colonization(), accepted: false, settlementCreated: false };
    }
    const result = completeCloudSettlementComponent(this._colonization(), delivery.projectId,
      delivery.componentId, date.year);
    if (result.accepted) this.setColonizationState(result.state);
    return result;
  }

  completeVenusTerminatorComponent(delivery: MercuryComponentDelivery, date: SimulationMonthDate):
  { readonly accepted: boolean; readonly cityCreated: boolean } {
    const owned = this._mercuryComponentDeliveries().find(item => sameComponentDelivery(item, delivery));
    if (!delivery.projectId || delivery.projectKind !== 'terminator' || delivery.targetPlanet !== 'venus' ||
        !owned || !isSimulationDateDue({ year: delivery.arrivalYear, month: delivery.arrivalMonth }, date)) {
      return { accepted: false, cityCreated: false };
    }
    const definition = this.data.getColonizationContractDefinitions().terminator?.definition;
    const result = completeTerminatorConstructionComponent(this._colonization(), delivery.projectId,
      delivery.componentId, date.year, definition);
    if (result.accepted) this.setColonizationState(result.state);
    return { accepted: result.accepted, cityCreated: result.cityCreated };
  }

  updateVenusCloudSettlement(settlementId: string,
    patch: { readonly name?: string; readonly cloudSettlementState?: CloudSettlementOperatingState }): void {
    this.setColonizationState(updateCloudSettlement(this._colonization(), settlementId, patch));
  }

  planVenusSettlementTransition(settlementId: string,
    transition: VenusSettlementTransitionState): boolean {
    const state = this._colonization();
    const capabilities = this.data.getColonizationPlanet('venus').cloudSettlements
      ?.transitionCapabilities ?? [];
    const planned = planVenusTransition(state, settlementId, transition, capabilities);
    if (planned === state) return false;
    this.setColonizationState(planned);
    return true;
  }

  commitVenusSettlementTransition(settlementId: string,
    transition: VenusSettlementTransitionState): boolean {
    const state = this._colonization();
    const capabilities = this.data.getColonizationPlanet('venus').cloudSettlements
      ?.transitionCapabilities ?? [];
    const capability = capabilities.find(item => item.id === transition.capabilityId &&
      item.path === transition.path);
    if (!capability || transition.status !== 'committed' ||
        transition.committedYear !== this.gameYear() ||
        transition.completionYear !== transition.committedYear + capability.durationYears ||
        transition.completedYear !== null) return false;
    if ([...state.earthSettlerPool.allocations, ...state.venus.earthSettlerTransits]
      .some(item => item.target.planetId === 'venus' && item.target.kind === 'existing_settlement'
        && item.target.settlementId === settlementId)) return false;
    if (getVenusTransitionExecutionReasons({
      capability, destinationEnvironment: transition.destinationEnvironment,
      settlementId, settlement: state.venus.settlements[settlementId],
      state: state.venus, destinationRegionId: transition.destinationRegionId,
      data: this.data, terraforming: this._terraforming()['venus'],
      planet: this._planets()['venus'], completedTechs: this._completedTechs(),
      europaImpacted: this.europaState().impacted,
      availableResources: this.mercuryAvailableResources(),
    }).length > 0) return false;
    const result = commitVenusTransition(state, this._mercuryResources(),
      this.mercuryAvailableResources(), settlementId, transition, this.venusReachGraph(), capabilities);
    if (!result.committed) return false;
    this._mercuryResources.set(result.resources);
    this.setColonizationState(result.state);
    this.recordAnnualMercurySink(this.gameYear(), 'oneTimePurchases', transition.cost);
    return true;
  }

  private venusReachGraph(): RegionReachGraph {
    const map = this.data.getColonizationPocGeography('venus');
    return { planetId: map.planetId, regions: map.regions };
  }
}

function sameComponentDelivery(left: MercuryComponentDelivery,
  right: MercuryComponentDelivery): boolean {
  return left.id === right.id && left.componentId === right.componentId &&
    left.targetPlanet === right.targetPlanet && left.launchedYear === right.launchedYear &&
    left.launchedMonth === right.launchedMonth && left.arrivalYear === right.arrivalYear &&
    left.arrivalMonth === right.arrivalMonth && left.projectId === right.projectId &&
    left.projectKind === right.projectKind;
}
