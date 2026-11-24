import type { InvestmentPresetId } from './colonization.model';
import type { CloudSettlementFocus, OrdinarySettlementEnvironment,
  SettlementFocus } from './colonization-settlement.model';

/** PREPARED UNFUNDED metadata only. Not a paid contract or future save schema.
 * Plan05 funding is absent: D2 timing, verified payment/reservation ownership and
 * atomic debit/dispatch/arrival must exist before any live use. No edit/cancel API.
 */
export interface ExistingSettlerTarget {
  readonly kind: 'existing_settlement';
  readonly planetId: 'mars' | 'venus';
  readonly settlementId: string;
}

export interface OrdinaryFoundingSettlerTarget {
  readonly kind: 'ordinary_founding';
  readonly planetId: 'mars' | 'venus';
  readonly projectId: string;
  readonly settlementId: string;
  readonly settlementName: string;
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly primaryFocus: SettlementFocus;
  readonly investmentPresetId: InvestmentPresetId;
}

export interface CloudProjectSettlerTarget {
  readonly kind: 'cloud_project';
  readonly planetId: 'venus';
  readonly projectId: string;
  readonly settlementId: string;
  readonly name: string;
  readonly siteId: string;
  readonly primaryFocus: CloudSettlementFocus;
  readonly investmentPresetId: InvestmentPresetId;
}

export type PreparedSettlerTarget = ExistingSettlerTarget | OrdinaryFoundingSettlerTarget
  | CloudProjectSettlerTarget;

export interface PreparedUnfundedSettlerDraft {
  readonly id: string;
  readonly target: PreparedSettlerTarget;
  /** Zero is a retained empty draft, NOT cancellation or claim release. */
  readonly settlers: number;
}

/** Hypothetical shape validation, never approval of propulsion or zero-duration travel. */
export interface HypotheticalSettlerFlight {
  readonly id: string;
  readonly allocationId: string;
  readonly target: PreparedSettlerTarget;
  readonly settlers: number;
  readonly launchedYear: number;
  readonly arrivalYear: number;
  readonly propulsionMode: 'chemical' | 'fusion';
}

export interface SettlerAccountingQuery {
  readonly unallocatedOnEarth: number;
  readonly allocations: readonly PreparedUnfundedSettlerDraft[];
  readonly inFlight: readonly HypotheticalSettlerFlight[];
  /** Caller supplies only actual residents, excluding drafts and travellers. */
  readonly residentPopulation: number;
}

export interface SettlerAccountingTotals {
  readonly unallocated: number;
  readonly allocated: number;
  readonly inFlight: number;
  readonly resident: number;
  readonly allPeople: number;
}

export type SettlerAccountingResult =
  | { readonly status: 'ready'; readonly totals: SettlerAccountingTotals }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' };