import type {
  DysonPanelFundingQuery, DysonPanelFundingResult,
} from '../../models/colonization-dyson-funding.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import { isDysonPanelFundingQuery } from '../../models/colonization-dyson-funding.validation';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const PANEL_COST_BATCH = 4_000_000_000_000n;

interface PanelCost {
  readonly commonOre: bigint;
  readonly rareMetals: bigint;
}

export function fundDysonPanelProduction(input: unknown): DysonPanelFundingResult {
  if (!isDysonPanelFundingQuery(input)) return rejected('invalid_input');
  const query = input;
  const stoppedForReplenishmentTarget = RESOURCES.some(resource =>
    query.resources[resource] < query.replenishmentTargets[resource]);
  const available = stoppedForReplenishmentTarget
    ? { commonOre: 0, rareMetals: 0 }
    : {
      commonOre: query.resources.commonOre - query.replenishmentTargets.commonOre,
      rareMetals: query.resources.rareMetals - query.replenishmentTargets.rareMetals,
    };
  const fundedPanelCount = stoppedForReplenishmentTarget
    ? 0
    : getMaximumAffordablePanels(query.requestedPanelCount, available, query);
  const cost = getPanelCost(fundedPanelCount, query);
  if (cost.commonOre > BigInt(Number.MAX_SAFE_INTEGER)
    || cost.rareMetals > BigInt(Number.MAX_SAFE_INTEGER)) return rejected('arithmetic_overflow');

  const payment: ResourceStore = {
    commonOre: Number(cost.commonOre),
    rareMetals: Number(cost.rareMetals),
    polarVolatiles: 0,
  };
  const result = Object.freeze({
    status: 'ready' as const,
    requestedPanelCount: query.requestedPanelCount,
    fundedPanelCount,
    stoppedForReplenishmentTarget,
    payment: Object.freeze(payment),
    remainingResources: Object.freeze({
      commonOre: query.resources.commonOre - payment.commonOre,
      rareMetals: query.resources.rareMetals - payment.rareMetals,
      polarVolatiles: query.resources.polarVolatiles,
    }),
  });
  return result;
}

function getMaximumAffordablePanels(requested: number, available: Readonly<Record<'commonOre' | 'rareMetals', number>>,
  query: DysonPanelFundingQuery): number {
  let low = 0n;
  let high = BigInt(requested);
  while (low < high) {
    const midpoint = (low + high + 1n) / 2n;
    const cost = getPanelCost(Number(midpoint), query);
    if (cost.commonOre <= BigInt(available.commonOre)
      && cost.rareMetals <= BigInt(available.rareMetals)) {
      low = midpoint;
    } else {
      high = midpoint - 1n;
    }
  }
  return Number(low);
}

function getPanelCost(panelCount: number, query: DysonPanelFundingQuery): PanelCost {
  const count = BigInt(panelCount);
  return {
    commonOre: divideCeiling(count * BigInt(query.costPerFourTrillionPanels.commonOre)),
    rareMetals: divideCeiling(count * BigInt(query.costPerFourTrillionPanels.rareMetals)),
  };
}

function divideCeiling(value: bigint): bigint {
  return (value + PANEL_COST_BATCH - 1n) / PANEL_COST_BATCH;
}

function rejected(reason: 'invalid_input' | 'arithmetic_overflow'): DysonPanelFundingResult {
  return Object.freeze({ status: 'rejected', reason });
}
