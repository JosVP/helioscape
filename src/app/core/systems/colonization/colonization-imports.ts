import type { EconomyArithmeticFailure } from '../../models/colonization-economy-arithmetic';
import type {
  ColonizationImportCostQuery, ColonizationImportCostResult,
} from '../../models/colonization-imports.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import { isColonizationImportCostQuery } from '../../models/colonization-imports.validation';
import {
  addEconomyAmounts, divideEconomyAmounts, multiplyEconomyAmounts, withEconomyArithmetic,
} from '../../models/colonization-economy-arithmetic';
import { ceilMercuryFraction, decimalFraction } from '../../models/mercury-payment';

interface UnroundedImportCost {
  readonly commonOre: number;
  readonly polarVolatiles: number;
}

export function getColonizationImportCost(query: unknown, paymentMultiplier = 1): ColonizationImportCostResult {
  if (!isColonizationImportCostQuery(query)) return rejected('invalid_input');

  const rawCost = withEconomyArithmetic((): UnroundedImportCost => {
    const foodOre = divideEconomyAmounts(query.deficitsTonnes.food,
      query.conversions.foodTonnesPerCommonOre);
    const mineralOre = divideEconomyAmounts(query.deficitsTonnes.minerals,
      query.conversions.mineralsTonnesPerCommonOre);
    const componentOre = divideEconomyAmounts(query.deficitsTonnes.components,
      query.conversions.componentsTonnesPerCommonOre);
    const surcharge = query.fusionDrivesUnlocked
      ? query.conversions.foodPolarVolatilesFractionAfterFusionDrives
      : query.conversions.foodPolarVolatilesFractionBeforeFusionDrives;
    return {
      commonOre: addEconomyAmounts(addEconomyAmounts(foodOre, mineralOre), componentOre),
      polarVolatiles: multiplyEconomyAmounts(foodOre, surcharge),
    };
  });
  if (isArithmeticFailure(rawCost)) return rawCost;

  const factor = decimalFraction(paymentMultiplier);
  const oreTerms = [
    [query.deficitsTonnes.food, query.conversions.foodTonnesPerCommonOre],
    [query.deficitsTonnes.minerals, query.conversions.mineralsTonnesPerCommonOre],
    [query.deficitsTonnes.components, query.conversions.componentsTonnesPerCommonOre],
  ].map(([tonnes = 0, conversion = 1]) => {
    const n = decimalFraction(tonnes);
    const d = decimalFraction(conversion);
    return { numerator: n.numerator * d.denominator, denominator: n.denominator * d.numerator };
  });
  const ore = oreTerms.reduce((total, term) => ({
    numerator: total.numerator * term.denominator + term.numerator * total.denominator,
    denominator: total.denominator * term.denominator,
  }), { numerator: 0n, denominator: 1n });
  const food = oreTerms[0];
  if (!food) return rejected('invalid_input');
  const surcharge = decimalFraction(query.fusionDrivesUnlocked
    ? query.conversions.foodPolarVolatilesFractionAfterFusionDrives
    : query.conversions.foodPolarVolatilesFractionBeforeFusionDrives);
  let cost: ResourceStore;
  try {
    cost = {
    commonOre: ceilMercuryFraction(ore.numerator, ore.denominator, factor),
    rareMetals: 0,
    polarVolatiles: ceilMercuryFraction(food.numerator * surcharge.numerator,
      food.denominator * surcharge.denominator, factor),
    };
  } catch (error) {
    if (error instanceof RangeError) return rejected('arithmetic_overflow');
    throw error;
  }
  if (!Object.values(cost).every(value => Number.isSafeInteger(value) && value >= 0)) {
    return rejected('arithmetic_overflow');
  }
  return Object.freeze({ status: 'ready', cost: Object.freeze(cost) });
}

function isArithmeticFailure(
  value: UnroundedImportCost | EconomyArithmeticFailure,
): value is EconomyArithmeticFailure {
  return 'status' in value && value.status === 'rejected';
}

function rejected(reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision'):
ColonizationImportCostResult {
  return Object.freeze({ status: 'rejected', reason });
}
