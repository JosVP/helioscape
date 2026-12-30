import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type {
  ColonizationRoutineImportFundingQuery, ColonizationRoutineImportInvoiceResult,
} from '../../models/colonization-import-funding.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import { getColonizationImportCost } from './colonization-imports';

const MERCURY_RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;

export interface WorkingRoutineImportInvoice {
  readonly planetId: 'mars' | 'venus';
  readonly requestedTonnes: ColonyResourceAmounts;
  readonly importedTonnes: ColonyResourceAmounts;
}

export interface CostedRoutineImportInvoices {
  readonly status: 'ready';
  readonly invoices: readonly ColonizationRoutineImportInvoiceResult[];
  readonly payment: ResourceStore;
}

export interface RoutineImportCostFailure {
  readonly status: 'overflow' | 'precision' | 'invalid';
}

export type RoutineImportCostTrial = CostedRoutineImportInvoices | RoutineImportCostFailure;

export function costRoutineImportInvoices(
  query: ColonizationRoutineImportFundingQuery,
  invoices: readonly WorkingRoutineImportInvoice[],
): RoutineImportCostTrial {
  const results: ColonizationRoutineImportInvoiceResult[] = [];
  const payment = { commonOre: 0n, rareMetals: 0n, polarVolatiles: 0n };
  const cumulativeTonnes = { food: 0, minerals: 0, components: 0 };
  let previousCost: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

  for (const invoice of invoices) {
    for (const good of ['food', 'minerals', 'components'] as const) {
      cumulativeTonnes[good] += invoice.importedTonnes[good];
    }
    const cost = getColonizationImportCost({
      deficitsTonnes: cumulativeTonnes,
      fusionDrivesUnlocked: query.fusionDrivesUnlocked,
      conversions: query.conversions,
    }, query.paymentMultiplier);
    if (cost.status === 'rejected') {
      if (cost.reason === 'arithmetic_precision') return { status: 'precision' };
      return cost.reason === 'invalid_input' ? { status: 'invalid' } : { status: 'overflow' };
    }
    const invoiceCost = {
      commonOre: cost.cost.commonOre - previousCost.commonOre,
      rareMetals: cost.cost.rareMetals - previousCost.rareMetals,
      polarVolatiles: cost.cost.polarVolatiles - previousCost.polarVolatiles,
    };
    previousCost = cost.cost;
    for (const resource of MERCURY_RESOURCES) payment[resource] += BigInt(invoiceCost[resource]);
    results.push(Object.freeze({
      planetId: invoice.planetId,
      requestedTonnes: Object.freeze({ ...invoice.requestedTonnes }),
      importedTonnes: Object.freeze({ ...invoice.importedTonnes }),
      unmetTonnes: Object.freeze({
        food: invoice.requestedTonnes.food - invoice.importedTonnes.food,
        minerals: invoice.requestedTonnes.minerals - invoice.importedTonnes.minerals,
        components: invoice.requestedTonnes.components - invoice.importedTonnes.components,
      }),
      payment: Object.freeze(invoiceCost),
    }));
  }
  if (MERCURY_RESOURCES.some(resource => payment[resource] > BigInt(Number.MAX_SAFE_INTEGER))) {
    return { status: 'overflow' };
  }
  return { status: 'ready', invoices: Object.freeze(results), payment: {
    commonOre: Number(payment.commonOre),
    rareMetals: Number(payment.rareMetals),
    polarVolatiles: Number(payment.polarVolatiles),
  } };
}
