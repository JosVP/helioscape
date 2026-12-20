import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type {
  ColonizationRoutineImportFundingQuery, ColonizationRoutineImportFundingResult,
} from '../../models/colonization-import-funding.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import { isColonizationRoutineImportFundingQuery } from '../../models/colonization-import-funding.validation';
import {
  costRoutineImportInvoices, type CostedRoutineImportInvoices, type WorkingRoutineImportInvoice,
} from './colonization-import-funding-cost';

const PLANETS = ['mars', 'venus'] as const;
const GOODS = ['food', 'minerals', 'components'] as const;
const MERCURY_RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
type Good = typeof GOODS[number];

interface MutableGoods {
  food: number;
  minerals: number;
  components: number;
}

interface MutableWorkingInvoice extends WorkingRoutineImportInvoice {
  readonly importedTonnes: MutableGoods;
}

interface RoundingRemainder {
  readonly invoiceIndex: number;
  readonly good: Good;
  readonly value: bigint;
  readonly planetRank: number;
  readonly goodRank: number;
}

export function allocateColonizationRoutineImports(
  input: unknown,
): ColonizationRoutineImportFundingResult {
  if (!isColonizationRoutineImportFundingQuery(input)) return rejected('invalid_input');
  const query = input;
  const demand = totalDemand(query);
  const denominator = demand === 0n ? 1n : demand;
  let low = 0n;
  let high = denominator;

  // Keep one exact share across both invoices; BigInt preserves whole-tonne boundaries.
  while (low < high) {
    const midpoint = (low + high + 1n) / 2n;
    const candidate = createWorkingInvoices(query, midpoint, denominator);
    if (!candidate) return rejected('invalid_input');
    const trial = costRoutineImportInvoices(query, candidate);
    if (trial.status === 'precision') return rejected('arithmetic_precision');
    if (trial.status === 'invalid') return rejected('invalid_input');
    if (trial.status === 'ready' && isAffordable(query.availableResources, trial.payment)) {
      low = midpoint;
    } else {
      high = midpoint - 1n;
    }
  }

  const invoices = createWorkingInvoices(query, low, denominator);
  if (!invoices) return rejected('invalid_input');
  const base = costRoutineImportInvoices(query, invoices);
  if (base.status === 'precision') return rejected('arithmetic_precision');
  if (base.status === 'invalid') return rejected('invalid_input');
  if (base.status !== 'ready') return rejected('arithmetic_overflow');
  const roundingResult = distributeRoundingRemainders(query, invoices, low, denominator);
  if (roundingResult === 'precision') return rejected('arithmetic_precision');
  if (roundingResult === 'invalid') return rejected('invalid_input');
  const settled = costRoutineImportInvoices(query, invoices);
  if (settled.status === 'precision') return rejected('arithmetic_precision');
  if (settled.status === 'invalid') return rejected('invalid_input');
  if (settled.status !== 'ready' || !isAffordable(query.availableResources, settled.payment)) {
    return rejected('arithmetic_overflow');
  }
  return makeReadyResult(query.availableResources, settled);
}

function totalDemand(query: ColonizationRoutineImportFundingQuery): bigint {
  return query.bills.reduce((total, bill) => total + GOODS.reduce((sum, good) =>
    sum + BigInt(bill.requestedTonnes[good]), 0n), 0n);
}

function createWorkingInvoices(query: ColonizationRoutineImportFundingQuery,
  numerator: bigint, denominator: bigint): MutableWorkingInvoice[] | null {
  const invoices = PLANETS.flatMap(planetId => {
    const bill = query.bills.find(item => item.planetId === planetId);
    if (!bill) return [];
    const importedTonnes: MutableGoods = {
      food: scaleTonnes(bill.requestedTonnes.food, numerator, denominator),
      minerals: scaleTonnes(bill.requestedTonnes.minerals, numerator, denominator),
      components: scaleTonnes(bill.requestedTonnes.components, numerator, denominator),
    };
    return { planetId, requestedTonnes: bill.requestedTonnes, importedTonnes };
  });
  return invoices.length === PLANETS.length ? invoices : null;
}

function scaleTonnes(amount: number, numerator: bigint, denominator: bigint): number {
  return Number(BigInt(amount) * numerator / denominator);
}

function distributeRoundingRemainders(query: ColonizationRoutineImportFundingQuery,
  invoices: MutableWorkingInvoice[], numerator: bigint, denominator: bigint): 'ready' | 'precision' | 'invalid' {
  if (numerator === denominator) return 'ready';
  const preferred = query.year % 2 === 0 ? 'mars' : 'venus';
  const candidates = invoices.flatMap((invoice, invoiceIndex) =>
    GOODS.flatMap((good, goodRank) => {
      const remainder = BigInt(invoice.requestedTonnes[good]) * numerator % denominator;
      return remainder > 0n && invoice.importedTonnes[good] < invoice.requestedTonnes[good]
        ? [{ invoiceIndex, good, value: remainder,
          planetRank: invoice.planetId === preferred ? 0 : 1, goodRank }]
        : [];
    }));
  candidates.sort(compareRemainders);

  for (const candidate of candidates) {
    const invoice = invoices[candidate.invoiceIndex];
    invoice.importedTonnes[candidate.good] += 1;
    const trial = costRoutineImportInvoices(query, invoices);
    if (trial.status === 'precision') return 'precision';
    if (trial.status === 'invalid') return 'invalid';
    if (trial.status !== 'ready' || !isAffordable(query.availableResources, trial.payment)) {
      invoice.importedTonnes[candidate.good] -= 1;
    }
  }
  return 'ready';
}

function compareRemainders(left: RoundingRemainder, right: RoundingRemainder): number {
  if (left.value !== right.value) return left.value > right.value ? -1 : 1;
  return left.planetRank - right.planetRank || left.goodRank - right.goodRank;
}

function isAffordable(available: Readonly<ResourceStore>, payment: Readonly<ResourceStore>): boolean {
  return MERCURY_RESOURCES.every(resource => payment[resource] <= available[resource]);
}

function makeReadyResult(available: Readonly<ResourceStore>, costed: CostedRoutineImportInvoices):
ColonizationRoutineImportFundingResult {
  const remainingResources: ResourceStore = {
    commonOre: available.commonOre - costed.payment.commonOre,
    rareMetals: available.rareMetals - costed.payment.rareMetals,
    polarVolatiles: available.polarVolatiles - costed.payment.polarVolatiles,
  };
  const result = Object.freeze({ status: 'ready' as const, invoices: costed.invoices,
    payment: Object.freeze({ ...costed.payment }),
    remainingResources: Object.freeze(remainingResources) });
  return result;
}

function rejected(reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision'):
ColonizationRoutineImportFundingResult {
  return Object.freeze({ status: 'rejected', reason });
}
