import type {
  DysonAnnualFundingRequest, DysonAnnualFundingResult, ResourceStore,
} from '@app/core/models';
import { buildDysonAllocationSnapshot } from './dyson-state.selectors';
import { TerminatorExpansionStateFacade } from './terminator-expansion-state.facade';
import { settleDysonAnnualFunding } from './dyson-annual-funding.reducer';

/** Root-owned atomic settlement of new Dyson panel materials and annual output. */
export abstract class DysonStateFacade extends TerminatorExpansionStateFacade {
  setMercuryReplenishmentTarget(resource: keyof ResourceStore, target: number): boolean {
    const minimum = this.data.getColonizationContractDefinitions()
      .dysonFunding.replenishmentTargets[resource];
    if (!Number.isSafeInteger(target) || target < minimum) return false;
    this._mercuryReplenishmentTargets.update(current =>
      current[resource] === target ? current : { ...current, [resource]: target });
    return true;
  }

  commitDysonAnnualFunding(request: DysonAnnualFundingRequest, year = this.gameYear()): DysonAnnualFundingResult {
    const ledger = this._colonization().annualResourceLedger;
    if (!ledger || ledger.year !== year || ledger.dysonMaterialsProcessed) {
      throw new Error('Dyson annual funding rejected: claim is unavailable or already processed');
    }
    const reduction = settleDysonAnnualFunding({
      paymentMultiplier: this.getMercuryPaymentMultiplier(),
      ...request,
      currentPanelCount: this._dysonPanelCount(),
      currentBacklog: this._dysonPanelsAwaitingLaunch(),
      requiredAllocatedPanels: buildDysonAllocationSnapshot(
        this._dysonPanelCount(), this._terraforming(),
      ).requiredAllocatedPanels,
      tier: this._dysonPanelTier(),
      resources: this._mercuryResources(),
      availableResources: this.mercuryAvailableResources(),
      replenishmentTargets: this._mercuryReplenishmentTargets(),
      tuning: this.data.getColonizationContractDefinitions().dysonFunding,
    });
    if (reduction.status !== 'ready') {
      throw new Error(`Dyson annual funding rejected: ${reduction.reason}`);
    }
    this._mercuryResources.set(reduction.resources);
    this._dysonPanelCount.set(reduction.result.panelCount);
    this._dysonPanelsAwaitingLaunch.set(reduction.result.panelsAwaitingLaunch);
    this._dysonCoveragePercent.set(reduction.result.coveragePercent);
    this._dysonEnergyWatts.set(reduction.result.energyWatts);
    this.recordAnnualMercurySink(year, 'dysonMaterials', reduction.result.payment);
    return reduction.result;
  }
}
