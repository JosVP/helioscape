import type {
  ColonizationPlanetId, ResourceStore, SettlementFocus,
} from '@app/core/models';
import type { ColonizationPopulationCostQuote } from '../../models/colonization-population-cost.model';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import type { DataService } from '../data.service';
import { getSettlerTargetIdentity, isPreparedSettlerTarget } from '../../models/colonization-settler.validation';
import { quoteTransport, transportClaims } from '../../systems/colonization/settler-transport-target';
import { nextChemicalDeparture } from '../../systems/colonization/earth-settler-transit-schedule';
import { reserveTransport, cancelTransport, launchTransport } from './settler-transport.reducer';
import { AnnualMercuryAccountingFacade } from './annual-mercury-accounting.facade';
import { commitSecondaryActivation as applySecondaryActivation } from './colonization-funded-command';

export abstract class SettlerTransportStateFacade extends AnnualMercuryAccountingFacade {
  protected constructor(data: DataService) { super(data); }

  quoteSettlerTransport(target: PreparedSettlerTarget, settlers: number): Readonly<ResourceStore> | null {
    if (!isPreparedSettlerTarget(target)) return null;
    const existing = this._colonization().earthSettlerPool.allocations.find(item =>
      getSettlerTargetIdentity(item.target) === getSettlerTargetIdentity(target));
    return quoteTransport(this.commandContext(), target, settlers, existing?.id);
  }

  reserveSettlerTransport(id: string, target: PreparedSettlerTarget, settlers: number,
    expected: Readonly<ResourceStore>): boolean {
    const result = reserveTransport(this.commandContext(), id, target, settlers, expected);
    if (!result.applied) return false;
    this._colonization.set(result.state);
    return true;
  }

  cancelSettlerTransport(id: string): boolean {
    const result = cancelTransport(this.commandContext(), id);
    if (!result.applied) return false;
    this._colonization.set(result.state);
    return true;
  }

  launchSettlerTransport(id: string, year: number, mode: 'chemical' | 'fusion'): boolean {
    const state = this._colonization();
    const allocation = state.earthSettlerPool.allocations.find(item => item.id === id);
    if (!allocation || !Number.isFinite(year) || year > this.gameYear()) return false;
    const fusion = this.data.getTransportUnlockNodeIds('fusion')
      .some(tech => this._completedTechs().includes(tech));
    if (mode === 'fusion' ? !fusion || year !== this.gameYear() : fusion ||
      nextChemicalDeparture(allocation.target.planetId,
        Math.max(state[allocation.target.planetId].lastSimulatedYear, allocation.createdYear), year) !== year) return false;
    const result = launchTransport(this.commandContext(), id, year, mode);
    if (!result.applied) return false;
    this._colonization.set(result.state);
    this._mercuryResources.set(result.resources);
    const flight = result.state[allocation.target.planetId].earthSettlerTransits
      .find(item => item.allocationId === id);
    if (!flight) throw new Error(`Settler transport launch "${id}" did not create a flight`);
    this.recordAnnualMercurySink(this.gameYear(), 'settlerTransport', flight.paidCost);
    return true;
  }

  protected commandContext() {
    return { state: this._colonization(), resources: this._mercuryResources(),
      available: this.mercuryAvailableResources(), data: this.data,
      terraforming: this._terraforming(), europaImpacted: this._europaState().impacted,
      oceanWorld: { planets: this._planets(), venusImpactComplete: this._europaState().impacted },
      completedTechs: this._completedTechs(),
      year: this.gameYear() };
  }

  commitSecondaryFocusActivation(planetId: ColonizationPlanetId, settlementId: string,
    focus: SettlementFocus, expectedQuote: ColonizationPopulationCostQuote, expectedYear: number): boolean {
    const result = applySecondaryActivation(this.commandContext(), planetId,
      settlementId, focus, expectedQuote, expectedYear);
    if (!result.applied) return false;
    this._colonization.set(result.colonization);
    this._mercuryResources.set(result.resources);
    this.recordAnnualMercurySink(expectedYear, 'oneTimePurchases', expectedQuote.mercuryCost);
    return true;
  }
}
