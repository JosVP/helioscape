import type { PreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import { startTerminatorExpansionTransaction } from './terminator-expansion-state.transaction';
import { TerminatorCommissionStateFacade } from './terminator-commission-state.facade';

/** Root-owned atomic funding and queue mutation for a Terminator capacity module. */
export abstract class TerminatorExpansionStateFacade extends TerminatorCommissionStateFacade {
  startVenusTerminatorExpansion(claim: PreparedTerminatorExpansionClaim): boolean {
    const definition = this.data.getColonizationContractDefinitions().terminator?.definition;
    const result = startTerminatorExpansionTransaction({
      state: this._colonization(),
      resources: this._mercuryResources(),
      availableResources: this.mercuryAvailableResources(),
      queue: this._mercuryBuildQueue(),
      deliveries: this._mercuryComponentDeliveries(),
      claim,
      definition,
      component: definition ? this.data.getMercuryComponent(definition.expansionComponentId) : undefined,
      year: this.gameYear(),
    });
    if (!result.started) return false;
    this.setColonizationState(result.state);
    this._mercuryResources.set(result.resources);
    this._mercuryBuildQueue.set(result.queue);
    return true;
  }
}
