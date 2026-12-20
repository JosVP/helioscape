import { hasContractKeys, isContractObject, isFiniteQuantity, isPositiveQuantity } from './colonization-contract-validation';
import { isColonyResourceAmounts } from './colonization-economy.validation';
import type {
  ColonizationImportConversionTuning, ColonizationImportCostResult, ColonizationImportCostQuery,
} from './colonization-imports.model';

const conversionKeys = [
  'foodTonnesPerCommonOre',
  'mineralsTonnesPerCommonOre',
  'componentsTonnesPerCommonOre',
  'foodPolarVolatilesFractionBeforeFusionDrives',
  'foodPolarVolatilesFractionAfterFusionDrives',
] as const;

export function isColonizationImportConversionTuning(
  value: unknown,
): value is ColonizationImportConversionTuning {
  if (!isContractObject(value) || !hasContractKeys(value, conversionKeys)) return false;
  const rates = conversionKeys.slice(0, 3);
  const surcharges = conversionKeys.slice(3);
  return rates.every(key => isPositiveQuantity(value[key]))
    && surcharges.every(key => isFiniteQuantity(value[key]) && value[key] <= 1);
}

export function isColonizationImportCostQuery(value: unknown): value is ColonizationImportCostQuery {
  return isContractObject(value) && hasContractKeys(value,
    ['deficitsTonnes', 'fusionDrivesUnlocked', 'conversions'])
    && isColonyResourceAmounts(value['deficitsTonnes'])
    && typeof value['fusionDrivesUnlocked'] === 'boolean'
    && isColonizationImportConversionTuning(value['conversions']);
}

export function isColonizationImportCostResult(value: unknown): value is ColonizationImportCostResult {
  if (!isContractObject(value)) return false;
  if (value['status'] === 'rejected') {
    return hasContractKeys(value, ['status', 'reason'])
      && (value['reason'] === 'invalid_input' || value['reason'] === 'arithmetic_overflow'
        || value['reason'] === 'arithmetic_precision');
  }
  const cost = value['cost'];
  return value['status'] === 'ready' && hasContractKeys(value, ['status', 'cost'])
    && isContractObject(cost) && hasContractKeys(cost, ['commonOre', 'rareMetals', 'polarVolatiles'])
    && ['commonOre', 'rareMetals', 'polarVolatiles']
      .every(resource => isFiniteQuantity(cost[resource]) && Number.isSafeInteger(cost[resource]));
}
