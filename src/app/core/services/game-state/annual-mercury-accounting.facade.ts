import type { ColonizationPlanetId, ResourceStore } from '@app/core/models';
import type {
  ColonizationAnnualPlanetAmounts, MercuryAnnualResourceSink,
} from '../../models/mercury-annual-resource-ledger.model';
import {
  beginMercuryAnnualLedger, recordMercuryColonizationImports, recordMercuryMining,
  recordMercurySink,
} from './mercury-annual-resource-ledger.reducer';
import { GameStateStore } from './game-state.store';
import type { DataService } from '../data.service';

export abstract class AnnualMercuryAccountingFacade extends GameStateStore {
  protected constructor(data: DataService) { super(data); }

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
