import type {
  DysonAnnualFundingRequest, DysonAnnualFundingResult, ResourceStore,
} from '@app/core/models';
import type { DysonPanelFundingTuning } from '../../models/colonization-dyson-funding.model';
import { DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE } from '../../systems/dyson.config';
import { fundDysonPanelProduction } from '../../systems/colonization/colonization-dyson-funding';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;

export interface DysonAnnualFundingInput extends DysonAnnualFundingRequest {
  readonly paymentMultiplier?: number;
  readonly currentPanelCount: number;
  readonly currentBacklog: number;
  readonly requiredAllocatedPanels: number;
  readonly tier: 'basic' | 'mid' | 'hardened';
  readonly resources: Readonly<ResourceStore>;
  readonly availableResources: Readonly<ResourceStore>;
  readonly replenishmentTargets: Readonly<ResourceStore>;
  readonly tuning: DysonPanelFundingTuning;
}

export type DysonAnnualFundingReduction =
  | { readonly status: 'ready'; readonly result: DysonAnnualFundingResult; readonly resources: ResourceStore }
  | { readonly status: 'rejected'; readonly reason: 'invalid_input' | 'funding_rejected' };

export function settleDysonAnnualFunding(input: DysonAnnualFundingInput): DysonAnnualFundingReduction {
  if (!isValidInput(input)) return { status: 'rejected', reason: 'invalid_input' };
  const survivingPanels = input.currentPanelCount - input.cmeLoss;
  const totalPanelCeiling = TOTAL_PANELS_FOR_FULL_COVERAGE + input.requiredAllocatedPanels;
  const panelsNeeded = Math.max(0, totalPanelCeiling
    - survivingPanels - input.currentBacklog);
  const funding = fundDysonPanelProduction({
    requestedPanelCount: Math.min(panelsNeeded, input.requestedPanelCount),
    resources: input.availableResources,
    replenishmentTargets: input.replenishmentTargets,
    costPerFourTrillionPanels: input.tuning.costPerFourTrillionPanels[input.tier],
  }, input.paymentMultiplier);
  if (funding.status !== 'ready') return { status: 'rejected', reason: 'funding_rejected' };

  const panelsAvailable = input.currentBacklog + funding.fundedPanelCount;
  const panelsLaunched = Math.min(panelsAvailable, input.launchCapacity,
    Math.max(0, totalPanelCeiling - survivingPanels));
  const panelCount = survivingPanels + panelsLaunched;
  const panelsAwaitingLaunch = panelsAvailable - panelsLaunched;
  const coveragePanels = Math.max(0, panelCount - Math.min(panelCount, input.requiredAllocatedPanels));
  const coveragePercent = Math.min(100, coveragePanels / TOTAL_PANELS_FOR_FULL_COVERAGE * 100);
  const energyWatts = coveragePanels * DYSON_ENERGY_PER_PANEL[input.tier];
  if (![panelCount, panelsAwaitingLaunch, coveragePercent, energyWatts]
    .every(Number.isFinite) || panelCount < 0 || panelsAwaitingLaunch < 0) {
    return { status: 'rejected', reason: 'invalid_input' };
  }
  return { status: 'ready', result: Object.freeze({ panelCount, panelsAwaitingLaunch,
    coveragePercent, energyWatts, cmeLoss: input.cmeLoss, payment: funding.payment }),
  resources: { commonOre: input.resources.commonOre - funding.payment.commonOre,
    rareMetals: input.resources.rareMetals - funding.payment.rareMetals,
    polarVolatiles: input.resources.polarVolatiles } };
}

function isValidInput(input: DysonAnnualFundingInput): boolean {
  return (input.paymentMultiplier === undefined || Number.isFinite(input.paymentMultiplier)
    && input.paymentMultiplier > 0 && input.paymentMultiplier <= 1)
    && Number.isSafeInteger(input.requestedPanelCount) && input.requestedPanelCount >= 0
    && Number.isSafeInteger(input.launchCapacity) && input.launchCapacity >= 0
    && Number.isSafeInteger(input.cmeLoss) && input.cmeLoss >= 0
    && Number.isSafeInteger(input.requiredAllocatedPanels) && input.requiredAllocatedPanels >= 0
    && Number.isFinite(input.currentPanelCount) && input.currentPanelCount >= input.cmeLoss
    && Number.isFinite(input.currentBacklog) && input.currentBacklog >= 0
    && ['basic', 'mid', 'hardened'].includes(input.tier)
    && RESOURCES.every(resource =>
      Number.isSafeInteger(input.resources[resource]) && input.resources[resource] >= 0
        && Number.isSafeInteger(input.availableResources[resource])
        && input.availableResources[resource] >= 0
        && Number.isSafeInteger(input.replenishmentTargets[resource])
        && input.replenishmentTargets[resource] >= input.tuning.replenishmentTargets[resource]
        && input.availableResources[resource] <= input.resources[resource]);
}
