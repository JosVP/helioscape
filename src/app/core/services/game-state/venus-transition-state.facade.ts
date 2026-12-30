import type { ColonizationState, VenusSettlementTransitionState } from '@app/core/models';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { commitVenusTransition, planVenusTransition } from './venus-transition-state.reducer';
import { SettlerTransportStateFacade } from './settler-transport-state.facade';
import { getVenusTransitionExecutionReasons } from '../../systems/colonization/venus-transition-execution-policy';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';

/** Current research quotes authorize only new transition payments; saved transitions keep their price. */
export abstract class VenusTransitionStateFacade extends SettlerTransportStateFacade {
  abstract setColonizationState(state: ColonizationState): void;

  planVenusSettlementTransition(settlementId: string,
    transition: VenusSettlementTransitionState): boolean {
    const state = this._colonization();
    const capabilities = this.transitionCapabilities();
    const planned = planVenusTransition(state, settlementId, transition, capabilities);
    if (planned === state) return false;
    this.setColonizationState(planned);
    return true;
  }

  commitVenusSettlementTransition(settlementId: string,
    transition: VenusSettlementTransitionState): boolean {
    const state = this._colonization();
    const capabilities = this.transitionCapabilities();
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
    let annualResourceLedger: ColonizationState['annualResourceLedger'];
    try {
      annualResourceLedger = recordMercurySink(result.state.annualResourceLedger,
        this.gameYear(), 'oneTimePurchases', transition.cost);
    } catch (error) { if (error instanceof RangeError) return false; throw error; }
    this._mercuryResources.set(result.resources);
    this.setColonizationState({ ...result.state, annualResourceLedger });
    return true;
  }

  private transitionCapabilities() {
    return this.data.getColonizationPlanet('venus').cloudSettlements
      ?.transitionCapabilities.map(capability =>
        ({ ...capability, cost: this.quoteMercuryPayment(capability.cost) })) ?? [];
  }

  private venusReachGraph(): RegionReachGraph {
    const map = this.data.getColonizationPocGeography('venus');
    return { planetId: map.planetId, regions: map.regions };
  }
}
