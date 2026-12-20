import type { ColonizationPlanetId } from './colonization.model';
import type { ColonyResourceAmounts } from './colonization-economy.model';
import type { ResourceStore } from './mercury-state.model';

export type ColonizationAnnualPlanetAmounts =
  Readonly<Record<ColonizationPlanetId, Readonly<ColonyResourceAmounts>>>;

export interface ColonizationAnnualPlanetActuals {
  readonly year: number;
  readonly importedTonnes: Readonly<ColonyResourceAmounts>;
  readonly unmetTonnes: Readonly<ColonyResourceAmounts>;
  readonly mercuryPayment: Readonly<ResourceStore>;
}

export interface MercuryAnnualResourceLedger {
  readonly year: number;
  readonly miningProduction: Readonly<ResourceStore>;
  readonly miningProductionRemainder: Readonly<ResourceStore>;
  readonly colonyImports: Readonly<ResourceStore>;
  readonly colonyImportPaymentsByPlanet: Readonly<Record<ColonizationPlanetId, Readonly<ResourceStore>>>;
  readonly colonyImportedTonnesByPlanet: ColonizationAnnualPlanetAmounts;
  readonly colonyUnmetTonnesByPlanet: ColonizationAnnualPlanetAmounts;
  readonly settlerTransport: Readonly<ResourceStore>;
  readonly dysonMaterials: Readonly<ResourceStore>;
  readonly dysonMaterialsProcessed: boolean;
  readonly oneTimePurchases: Readonly<ResourceStore>;
}

export type MercuryAnnualResourceSink = 'settlerTransport' | 'dysonMaterials' | 'oneTimePurchases';
