import type { EconomyArithmeticFailure } from '../../models/colonization-economy-arithmetic';
import type {
  ColonizationImportCostQuery, ColonizationImportCostResult,
} from '../../models/colonization-imports.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import { isColonizationImportCostQuery } from '../../models/colonization-imports.validation';
import {
  addEconomyAmounts, divideEconomyAmounts, multiplyEconomyAmounts, withEconomyArithmetic,
} from '../../models/colonization-economy-arithmetic';

interface UnroundedImportCost {
  readonly commonOre: number;
  readonly polarVolatiles: number;
}

export function getColonizationImportCost(query: unknown): ColonizationImportCostResult {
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

  const cost: ResourceStore = {
    commonOre: Math.ceil(rawCost.commonOre),
    rareMetals: 0,
    polarVolatiles: Math.ceil(rawCost.polarVolatiles),
  };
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
