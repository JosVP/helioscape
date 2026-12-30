import {
  hasContractKeys, isContractArray, isContractObject, isFiniteQuantity,
} from './colonization-contract-validation';
import { isColonyResourceAmounts } from './colonization-economy.validation';
import { isColonizationImportConversionTuning } from './colonization-imports.validation';
import type { ColonyResourceAmounts } from './colonization-economy.model';
import type {
  ColonizationRoutineImportBill, ColonizationRoutineImportFundingQuery,
  ColonizationRoutineImportFundingResult, ColonizationRoutineImportInvoiceResult,
} from './colonization-import-funding.model';
import type { ResourceStore } from './mercury-state.model';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const GOODS = ['food', 'minerals', 'components'] as const;

export function isColonizationRoutineImportFundingQuery(
  value: unknown,
): value is ColonizationRoutineImportFundingQuery {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'year', 'bills', 'availableResources', 'fusionDrivesUnlocked', 'conversions',
  ], ['paymentMultiplier']) || value['paymentMultiplier'] !== undefined &&
    (typeof value['paymentMultiplier'] !== 'number' || !Number.isFinite(value['paymentMultiplier'])
      || value['paymentMultiplier'] <= 0 || value['paymentMultiplier'] > 1)
    || typeof value['year'] !== 'number' || !Number.isSafeInteger(value['year']) || value['year'] < 0
    || !isContractArray(value['bills']) || value['bills'].length !== 2
    || typeof value['fusionDrivesUnlocked'] !== 'boolean'
    || !isColonizationImportConversionTuning(value['conversions'])
    || !isResourceStore(value['availableResources'])) return false;

  const bills = value['bills'];
  if (!bills.every(isRoutineImportBill)) return false;
  const planets = bills.map(bill => bill.planetId);
  return planets.includes('mars') && planets.includes('venus');
}

export function isColonizationRoutineImportFundingResult(
  value: unknown,
): value is ColonizationRoutineImportFundingResult {
  if (!isContractObject(value)) return false;
  if (value['status'] === 'rejected') {
    return hasContractKeys(value, ['status', 'reason'])
      && (value['reason'] === 'invalid_input' || value['reason'] === 'arithmetic_overflow'
        || value['reason'] === 'arithmetic_precision');
  }
  const payment = value['payment'];
  if (value['status'] !== 'ready' || !hasContractKeys(value, [
    'status', 'invoices', 'payment', 'remainingResources',
  ]) || !isResourceStore(payment) || !isResourceStore(value['remainingResources'])
    || !isContractArray(value['invoices']) || value['invoices'].length !== 2) return false;

  const invoices = value['invoices'];
  if (!invoices.every(isInvoiceResult)) return false;
  const mars = invoices.find(invoice => invoice.planetId === 'mars');
  const venus = invoices.find(invoice => invoice.planetId === 'venus');
  if (!mars || !venus) return false;
  return RESOURCES.every(resource => {
    const total = invoices.reduce((sum, invoice) => sum + BigInt(invoice.payment[resource]), 0n);
    return total <= BigInt(Number.MAX_SAFE_INTEGER) && Number(total) === payment[resource];
  });
}

function isRoutineImportBill(value: unknown): value is ColonizationRoutineImportBill {
  return isContractObject(value) && hasContractKeys(value, ['planetId', 'requestedTonnes'])
    && (value['planetId'] === 'mars' || value['planetId'] === 'venus')
    && isWholeGoods(value['requestedTonnes']);
}

function isInvoiceResult(value: unknown): value is ColonizationRoutineImportInvoiceResult {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'planetId', 'requestedTonnes', 'importedTonnes', 'unmetTonnes', 'payment',
  ]) || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus')) return false;
  const requested = value['requestedTonnes'];
  const imported = value['importedTonnes'];
  const unmet = value['unmetTonnes'];
  if (!isWholeGoods(requested) || !isWholeGoods(imported) || !isWholeGoods(unmet)
    || !isResourceStore(value['payment'])) return false;
  return GOODS.every(good => imported[good] + unmet[good] === requested[good]);
}

function isWholeGoods(value: unknown): value is ColonyResourceAmounts {
  return isColonyResourceAmounts(value)
    && GOODS.every(good => Number.isSafeInteger(value[good]));
}

function isResourceStore(value: unknown): value is Readonly<ResourceStore> {
  return isContractObject(value) && hasContractKeys(value, RESOURCES)
    && RESOURCES.every(resource => isFiniteQuantity(value[resource])
      && Number.isSafeInteger(value[resource]));
}
