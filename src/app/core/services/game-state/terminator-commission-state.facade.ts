import type { PreparedTerminatorCommissionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import { evaluateTerminatorRouteSafety } from '../../systems/colonization/colonization-terminator-route-safety';
import { startTerminatorCommissionTransaction } from './terminator-commission-state.transaction';
import { ResearchOutpostStateFacade } from './research-outpost-state.facade';
import type { ResourceStore } from '@app/core/models';
import { sameMercuryPayment } from '../../models/mercury-payment';

/** Root-owned one-shot funding and queue mutation for the provisional Terminator base. */
export abstract class TerminatorCommissionStateFacade extends ResearchOutpostStateFacade {
  startVenusTerminatorCommission(claim: PreparedTerminatorCommissionClaim,
    expectedCost?: Readonly<ResourceStore>): boolean {
    const contracts = this.data.getColonizationContractDefinitions();
    const prepared = contracts.terminator ?? null;
    const definition = prepared?.definition;
    if (expectedCost && (!definition || !sameMercuryPayment(expectedCost,
      this.quoteMercuryPayment(definition.basePackages.map(item => item.mercuryCost))))) return false;
    const geography = this.data.getColonizationPocGeography('venus');
    const terraforming = this._terraforming()['venus'];
    const routeSafety = evaluateTerminatorRouteSafety({
      project: prepared,
      visuals: geography.venusVisuals ?? null,
      regionBoundaries: geography.boundaries,
      terraforming,
      europaImpacted: this._europaState().impacted,
      mirrorsOperational: terraforming?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false,
      phases: this.data.getTerraformingPlanet('venus').phases,
    });
    const result = startTerminatorCommissionTransaction({
      paymentMultiplier: this.getMercuryPaymentMultiplier(),
      state: this._colonization(),
      resources: this._mercuryResources(),
      availableResources: this.mercuryAvailableResources(),
      queue: this._mercuryBuildQueue(),
      claim,
      definition,
      components: definition?.basePackages.map(item => this.data.getMercuryComponent(item.componentId)) ?? [],
      identity: this.data.getColonizationShared().identity,
      routeSafety,
      year: this.gameYear(),
    });
    if (!result.started) return false;
    this.setColonizationState(result.state);
    this._mercuryResources.set(result.resources);
    this._mercuryBuildQueue.set(result.queue);
    return true;
  }
}
