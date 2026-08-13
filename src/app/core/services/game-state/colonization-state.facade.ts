import type { ColonizationCommitment, ColonizationState, ColonizationPlanetId } from '@app/core/models';
import type { DataService } from '../data.service';
import { GameStateStore } from './game-state.store';
import {
  addAvailableSettlers, commitColonization, createInitialColonization, queueCommitment,
  setSettlementPopulation, syncPlanetPopulations,
} from './colonization-state.reducer';
import { INITIAL_YEAR } from './game-state.defaults';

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

  setColonizationSettlementPopulation(planetId: ColonizationPlanetId,
    settlementId: string, population: number): void {
    const stages = this.data.getColonizationShared().developmentStages;
    const state = setSettlementPopulation(this._colonization(), planetId, settlementId,
      population, this._gameYear(), stages);
    this.setColonizationState(state);
  }
}
