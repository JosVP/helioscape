import type {
  ColonizationPopulationCostQuery, ColonizationPopulationCostResult,
} from '../../models/colonization-population-cost.model';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import { isColonizationPopulationCostQuery } from '../../models/colonization-population-cost.validation';
import { getColonizationImportCost } from './colonization-imports';

const GOODS = ['food', 'minerals', 'components'] as const;

/** NOTE: Provisional odd-primary rule; matches Plan03's ceil(P / 2) activation-target convention. */
export function getSecondaryActivationBenchmark(primaryPopulation: number): number {
  return Math.ceil(primaryPopulation / 2);
}

/** Quotes a single funded command; local reserves cover each material before Mercury imports. */
export function quoteColonyPopulationCost(input: unknown, paymentMultiplier = 1): ColonizationPopulationCostResult {
  if (!isColonizationPopulationCostQuery(input)) return rejected('invalid_input');
  const multiplier = input.kind === 'secondary_activation' ? 1
    : input.supportTuning.tierCostMultipliers[input.settlementTier];
  const totals: ColonyResourceAmounts = {
    food: input.kind === 'secondary_activation' ? 0
      : costTonnes(input.supportTuning.firstYearTonnesPerResident.food, input.residentCount, multiplier),
    minerals: costTonnes(input.supportTuning.firstYearTonnesPerResident.minerals,
      input.residentCount, multiplier),
    components: costTonnes(input.supportTuning.firstYearTonnesPerResident.components,
      input.residentCount, multiplier),
  };
  if (!GOODS.every(good => Number.isSafeInteger(totals[good]) && totals[good] >= 0)
    || GOODS.some(good => good !== 'food' && totals[good] === 0)) {
    return rejected('arithmetic_overflow');
  }
  const localTonnes: ColonyResourceAmounts = {
    food: Math.min(input.localReserves.food, totals.food),
    minerals: Math.min(input.localReserves.minerals, totals.minerals),
    components: Math.min(input.localReserves.components, totals.components),
  };
  const importTonnes: ColonyResourceAmounts = {
    food: totals.food - localTonnes.food,
    minerals: totals.minerals - localTonnes.minerals,
    components: totals.components - localTonnes.components,
  };
  const payment = getColonizationImportCost({ deficitsTonnes: importTonnes,
    fusionDrivesUnlocked: input.fusionDrivesUnlocked, conversions: input.importConversions }, paymentMultiplier);
  if (payment.status !== 'ready') return payment;
  return Object.freeze({ status: 'ready', totalTonnes: Object.freeze(totals),
    localTonnes: Object.freeze(localTonnes), importTonnes: Object.freeze(importTonnes),
    mercuryCost: payment.cost });
}

function costTonnes(rate: number, residents: number, multiplier: number): number {
  // Decimal game tuning is interpreted by its authored shortest representation, not binary ulps.
  return ceilExactProduct(rate, residents, multiplier);
}

function ceilExactProduct(...factors: readonly number[]): number {
  let numerator = 1n;
  let scale = 0;
  for (const factor of factors) {
    const [mantissa = '', exponentText] = factor.toString().toLowerCase().split('e');
    const exponent = exponentText === undefined ? 0 : Number(exponentText);
    const [whole = '0', fraction = ''] = mantissa.split('.');
    numerator *= BigInt(`${whole}${fraction}`);
    scale += fraction.length - exponent;
  }
  if (scale < 0) {
    numerator *= 10n ** BigInt(-scale);
    scale = 0;
  }
  const denominator = 10n ** BigInt(scale);
  return Number((numerator + denominator - 1n) / denominator);
}

function rejected(reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision'):
ColonizationPopulationCostResult {
  return Object.freeze({ status: 'rejected', reason });
}
