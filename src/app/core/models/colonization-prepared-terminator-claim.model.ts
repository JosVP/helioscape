/** Structural UNFUNDED hypotheses only; no residents, paid receipts or construction facts. */
export interface PreparedTerminatorExpansionClaim {
  readonly kind: 'terminator_expansion';
  readonly funding: 'unfunded';
  readonly projectId: string;
  readonly cityId: string;
  readonly planetId: 'venus';
  readonly routeId: string;
  readonly claimedYear: number;
}

export interface PreparedTerminatorCommissionClaim extends Omit<PreparedTerminatorExpansionClaim, 'kind'> {
  readonly kind: 'terminator_commission';
  readonly name: string;
}

export type PreparedTerminatorClaim = PreparedTerminatorCommissionClaim | PreparedTerminatorExpansionClaim;