import type { ColonizationPlanetId, ColonizationState, ResourceStore } from '@app/core/models';
import type {
  ColonizationAnnualPlanetAmounts, MercuryAnnualResourceSink,
} from '../../models/mercury-annual-resource-ledger.model';
import {
  beginMercuryAnnualLedger, recordMercuryColonizationImports, recordMercuryMining,
  recordMercurySink,
} from './mercury-annual-resource-ledger.reducer';
import { GameStateStore } from './game-state.store';
import type { DataService } from '../data.service';
import {
  canPayMercuryPayment, molecularFabricationMultiplier, quoteMercuryPayment, sameMercuryPayment,
} from '../../models/mercury-payment';

export abstract class AnnualMercuryAccountingFacade extends GameStateStore {
  protected constructor(data: DataService) { super(data); }

  getMercuryPaymentMultiplier(): number {
    return molecularFabricationMultiplier(this._completedTechs(), this.data);
  }

  quoteMercuryPayment(charges: Readonly<Partial<ResourceStore>> |
    readonly Readonly<Partial<ResourceStore>>[]): Readonly<ResourceStore> {
    return quoteMercuryPayment(charges, this.getMercuryPaymentMultiplier());
  }

  /** Root confirmation always recomputes the invoice; already-paid work never enters here. */
  payMercuryPayment(charges: Readonly<Partial<ResourceStore>> |
    readonly Readonly<Partial<ResourceStore>>[], expected: Readonly<ResourceStore>): boolean {
    let cost: Readonly<ResourceStore>;
    try { cost = this.quoteMercuryPayment(charges); }
    catch (error) { if (error instanceof RangeError) return false; throw error; }
    if (!sameMercuryPayment(cost, expected)
      || !canPayMercuryPayment(this.mercuryAvailableResources(), cost)) return false;
    let ledger: ColonizationState['annualResourceLedger'];
    try {
      ledger = recordMercurySink(this._colonization().annualResourceLedger,
        this.gameYear(), 'oneTimePurchases', cost);
    } catch (error) { if (error instanceof RangeError) return false; throw error; }
    this._mercuryResources.update(resources => ({
      commonOre: resources.commonOre - cost.commonOre,
      rareMetals: resources.rareMetals - cost.rareMetals,
      polarVolatiles: resources.polarVolatiles - cost.polarVolatiles,
    }));
    this._colonization.update(state => ({ ...state, annualResourceLedger: ledger }));
    return true;
  }

  beginAnnualMercuryAccounting(year: number): void {
    this._colonization.update(state => ({ ...state,
      annualResourceLedger: beginMercuryAnnualLedger(state.annualResourceLedger, year) }));
  }

  recordAnnualMercuryMining(year: number, production: Readonly<ResourceStore>,
    remainder: Readonly<ResourceStore>): void {
    this._colonization.update(state => ({ ...state,
      annualResourceLedger: recordMercuryMining(state.annualResourceLedger, year, production, remainder) }));
  }

  recordAnnualMercuryImports(year: number,
    payments: Readonly<Record<ColonizationPlanetId, Readonly<ResourceStore>>>,
    importedTonnes: ColonizationAnnualPlanetAmounts,
    unmetTonnes: ColonizationAnnualPlanetAmounts): void {
    this._colonization.update(state => ({ ...state,
      annualResourceLedger: recordMercuryColonizationImports(state.annualResourceLedger, year,
        payments, importedTonnes, unmetTonnes) }));
  }

  recordAnnualMercurySink(year: number, sink: MercuryAnnualResourceSink,
    payment: Readonly<ResourceStore>): void {
    this._colonization.update(state => ({ ...state,
      annualResourceLedger: recordMercurySink(state.annualResourceLedger, year, sink, payment) }));
  }
}
