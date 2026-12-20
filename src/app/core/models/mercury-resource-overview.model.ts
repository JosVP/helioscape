import type { ResourceStore } from './mercury-state.model';
import type { MercuryAnnualResourceLedger } from './mercury-annual-resource-ledger.model';

export interface MercuryResourceAnnualFlow {
  readonly stock: number;
  readonly projectedProduction: number;
  readonly propulsionRepairs: number;
  readonly colonyImports: number;
  readonly dysonMaterials: number;
  readonly projectedNet: number;
}

export interface MercuryAnnualResourceOverview {
  readonly year: number;
  readonly resources: Readonly<Record<keyof ResourceStore, MercuryResourceAnnualFlow>>;
  readonly lastYearActuals: MercuryAnnualResourceLedger | null;
}

export type MercuryAnnualResourceOverviewResult =
  | { readonly status: 'ready'; readonly overview: MercuryAnnualResourceOverview }
  | { readonly status: 'unavailable'; readonly reason: string };
