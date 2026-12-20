import type { ResourceStore } from './mercury-state.model';

/** Approved panel material cost per four trillion newly produced panels. */
export interface DysonPanelCostPerBatch {
  readonly commonOre: number;
  readonly rareMetals: number;
}

export type DysonPanelTier = 'basic' | 'mid' | 'hardened';

export interface DysonPanelFundingTuning {
  readonly replenishmentTargets: Readonly<ResourceStore>;
  readonly costPerFourTrillionPanels: Readonly<Record<DysonPanelTier, DysonPanelCostPerBatch>>;
}

export interface DysonPanelFundingQuery {
  /** New panels this year only; awaiting-launch backlog was already funded. */
  readonly requestedPanelCount: number;
  /** Resource stock after higher-priority annual claims. */
  readonly resources: Readonly<ResourceStore>;
  readonly replenishmentTargets: Readonly<ResourceStore>;
  readonly costPerFourTrillionPanels: DysonPanelCostPerBatch;
}

export interface DysonPanelFundingReady {
  readonly status: 'ready';
  readonly requestedPanelCount: number;
  readonly fundedPanelCount: number;
  readonly stoppedForReplenishmentTarget: boolean;
  readonly payment: Readonly<ResourceStore>;
  readonly remainingResources: Readonly<ResourceStore>;
}

export type DysonPanelFundingResult =
  | DysonPanelFundingReady
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'arithmetic_overflow' };
