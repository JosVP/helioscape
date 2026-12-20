import type { ResourceStore } from './mercury-state.model';

export interface DysonAnnualFundingRequest {
  readonly requestedPanelCount: number;
  readonly launchCapacity: number;
  readonly cmeLoss: number;
}

export interface DysonAnnualFundingResult {
  readonly panelCount: number;
  readonly panelsAwaitingLaunch: number;
  readonly coveragePercent: number;
  readonly energyWatts: number;
  readonly cmeLoss: number;
  readonly payment: Readonly<ResourceStore>;
}
