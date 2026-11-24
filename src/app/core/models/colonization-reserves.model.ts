/** Single-resource, caller-snapshotted interval. All quantities are fractional tonnes. */
export interface ResourceIntervalQuery {
  readonly startingStock: number;
  readonly annualProduction: number;
  readonly annualConsumption: number;
  readonly elapsedYears: number;
  /** Total END-OF-INTERVAL expansion obligations, NOT an annual rate.
   * Running demand is settled first; costs precede residual surplus storage.
   * This does not establish chronological multi-year funding equivalence (Plan05).
   */
  readonly additionalCosts: number;
  readonly reserveCapacityConsumptionRatio: number;
}

export interface ResourceIntervalReady {
  readonly status: 'ready';
  readonly endingStock: number;
  readonly capacity: number;
  readonly annualNet: number;
  /** Signed interval production minus consumption minus explicit total costs. */
  readonly intervalNet: number;
  readonly intervalProduction: number;
  readonly intervalConsumption: number;
  readonly uncoveredImports: number;
  readonly wastedOutput: number;
  /** Surplus plus starting stock used once for costs, excluding imports. */
  readonly localSupplyConsumedByCosts: number;
}

export type ResourceIntervalFailure =
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision' }
  | { readonly status: 'approval_required'; readonly reason: 'reserve_capacity_shrink' };

export type ResourceIntervalResult = ResourceIntervalReady | ResourceIntervalFailure;