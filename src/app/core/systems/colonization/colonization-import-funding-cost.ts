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

  for (const invoice of invoices) {
    const cost = getColonizationImportCost({
      deficitsTonnes: invoice.importedTonnes,
      fusionDrivesUnlocked: query.fusionDrivesUnlocked,
      conversions: query.conversions,
    });
    if (cost.status === 'rejected') {
      if (cost.reason === 'arithmetic_precision') return { status: 'precision' };
      return cost.reason === 'invalid_input' ? { status: 'invalid' } : { status: 'overflow' };
    }
    for (const resource of MERCURY_RESOURCES) payment[resource] += BigInt(cost.cost[resource]);
    results.push(Object.freeze({
      planetId: invoice.planetId,
      requestedTonnes: Object.freeze({ ...invoice.requestedTonnes }),
      importedTonnes: Object.freeze({ ...invoice.importedTonnes }),
      unmetTonnes: Object.freeze({
        food: invoice.requestedTonnes.food - invoice.importedTonnes.food,
        minerals: invoice.requestedTonnes.minerals - invoice.importedTonnes.minerals,
        components: invoice.requestedTonnes.components - invoice.importedTonnes.components,
      }),
      payment: Object.freeze({ ...cost.cost }),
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
