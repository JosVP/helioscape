import type {
  CloudCityBuildProject, CloudCityOperatingState, ColonizationCommitment, ColonizationState,
  ColonizationPlanetId, MercuryQueueEntry, ResourceStore,
  VenusSettlementTransitionState,
} from '@app/core/models';
import type { DataService } from '../data.service';
import { GameStateStore } from './game-state.store';
import {
  addAvailableSettlers, commitColonization, createInitialColonization, queueCommitment,
  setEarthSettlerQueue,
  setSettlementPopulation, syncPlanetPopulations,
} from './colonization-state.reducer';
import { INITIAL_YEAR } from './game-state.defaults';
import {
  completeCloudCityComponent, startCloudCityProject, updateCloudCity,
} from './cloud-city-state.reducer';
import { commitVenusTransition, planVenusTransition } from './venus-transition-state.reducer';

/** Focused mutation facade for authoritative colonization and aggregate population state. */
export abstract class ColonizationStateFacade extends GameStateStore {
  protected constructor(data: DataService) { super(data); }

  protected createInitialColonizationState(): ColonizationState {
    return createInitialColonization(this.data.getAllColonizationPlanets(), INITIAL_YEAR,
      this.data.getColonizationShared().developmentStages);
  }

  setColonizationState(state: ColonizationState): void {
    this._colonization.set(state);
    this._planets.update((planets) => syncPlanetPopulations(planets, state));
  }

  queueColonizationCommitment(commitment: ColonizationCommitment): boolean {
    const result = queueCommitment(this._colonization(), commitment);
    if (result.queued) this._colonization.set(result.state);
    return result.queued;
  }

  commitColonizationAction(commitment: ColonizationCommitment): boolean {
    const result = commitColonization(this._colonization(), this._mercuryResources(),
      this.mercuryAvailableResources(), commitment);
    if (!result.queued) return false;
    this._colonization.set(result.state);
    this._mercuryResources.set(result.resources);
    return true;
  }

  addColonizationSettlers(planetId: ColonizationPlanetId, amount: number): void {
    this._colonization.update((state) => addAvailableSettlers(state, planetId, amount));
  }

  setQueuedEarthSettlers(planetId: ColonizationPlanetId, amount: number): void {
    this._colonization.update((state) => setEarthSettlerQueue(state, planetId, amount));
  }

  setColonizationSettlementPopulation(planetId: ColonizationPlanetId,
    settlementId: string, population: number): void {
    const stages = this.data.getColonizationShared().developmentStages;
    const state = setSettlementPopulation(this._colonization(), planetId, settlementId,
      population, this._gameYear(), stages);
    this.setColonizationState(state);
  }

  startVenusCloudCityProject(project: CloudCityBuildProject,
    entries: readonly MercuryQueueEntry[], totalCost: Readonly<ResourceStore>): boolean {
    const result = startCloudCityProject(this._colonization(), this._mercuryResources(),
      this.mercuryAvailableResources(), this._mercuryBuildQueue(), project, entries, totalCost);
    if (!result.started) return false;
    this._colonization.set(result.state);
    this._mercuryResources.set(result.resources);
    this._mercuryBuildQueue.set(result.queue);
    return true;
  }

  completeVenusCloudCityComponent(projectId: string, componentId: string, year: number): boolean {
    const result = completeCloudCityComponent(this._colonization(), projectId, componentId, year);
    this.setColonizationState(result.state);
    return result.cityCreated;
  }

  updateVenusCloudCity(settlementId: string,
    patch: { readonly name?: string; readonly cloudCityState?: CloudCityOperatingState }): void {
    this.setColonizationState(updateCloudCity(this._colonization(), settlementId, patch));
  }

  planVenusSettlementTransition(settlementId: string,
    transition: VenusSettlementTransitionState): void {
    this.setColonizationState(planVenusTransition(this._colonization(), settlementId, transition));
  }

  commitVenusSettlementTransition(settlementId: string,
    transition: VenusSettlementTransitionState): boolean {
    const result = commitVenusTransition(this._colonization(), this._mercuryResources(),
      this.mercuryAvailableResources(), settlementId, transition);
    if (!result.committed) return false;
    this._mercuryResources.set(result.resources);
    this.setColonizationState(result.state);
    return true;
  }
}
