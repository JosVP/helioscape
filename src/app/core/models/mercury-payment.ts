import type { ResourceStore } from './mercury-state.model';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;

/** Exact authored decimal arithmetic. Aggregate all charges, discount, then ceil once. */
export function quoteMercuryPayment(
  charges: Readonly<Partial<ResourceStore>> | readonly Readonly<Partial<ResourceStore>>[],
  multiplier = 1,
): Readonly<ResourceStore> {
  const terms: readonly Readonly<Partial<ResourceStore>>[] = isPaymentTerms(charges) ? charges : [charges];
  const factor = decimalFraction(multiplier);
  if (multiplier <= 0 || multiplier > 1) throw new RangeError('Invalid Mercury payment multiplier');
  const result: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
  for (const resource of RESOURCES) {
    let numerator = 0n;
    let denominator = 1n;
    for (const term of terms) {
      const fraction = decimalFraction(term[resource] ?? 0);
      numerator = numerator * fraction.denominator + fraction.numerator * denominator;
      denominator *= fraction.denominator;
    }

    result[resource] = ceilMercuryFraction(numerator, denominator, factor);
  }
  return Object.freeze(result);
}

function isPaymentTerms(charges: Readonly<Partial<ResourceStore>> |
  readonly Readonly<Partial<ResourceStore>>[]): charges is readonly Readonly<Partial<ResourceStore>>[] {
  return Array.isArray(charges);
}

export interface MercuryPaymentFraction {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

export function decimalFraction(value: number): MercuryPaymentFraction {
  if (!Number.isFinite(value) || value < 0) throw new RangeError('Invalid Mercury payment amount');
  const [mantissa = '0', exponentText = '0'] = value.toString().toLowerCase().split('e');
  const [whole = '0', fraction = ''] = mantissa.split('.');
  const scale = fraction.length - Number(exponentText);
  return scale < 0
    ? { numerator: BigInt(whole + fraction) * 10n ** BigInt(-scale), denominator: 1n }
    : { numerator: BigInt(whole + fraction), denominator: 10n ** BigInt(scale) };
}

/** For rational prices (imports/panels), apply research before losing fractional currency. */
export function ceilMercuryFraction(numerator: bigint, denominator: bigint,
  multiplier: MercuryPaymentFraction = { numerator: 1n, denominator: 1n }): number {
  if (numerator < 0n || denominator <= 0n || multiplier.numerator <= 0n
    || multiplier.denominator <= 0n) throw new RangeError('Invalid Mercury payment fraction');
  const n = numerator * multiplier.numerator;
  const d = denominator * multiplier.denominator;
  const amount = Number((n + d - 1n) / d);
  if (!Number.isSafeInteger(amount)) throw new RangeError('Mercury payment overflow');
  return amount;
}

export function sameMercuryPayment(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return RESOURCES.every(resource => left[resource] === right[resource]);
}

export function canPayMercuryPayment(available: Readonly<ResourceStore>,
  cost: Readonly<ResourceStore>): boolean {
  return RESOURCES.every(resource => Number.isSafeInteger(cost[resource]) && cost[resource] >= 0
    && available[resource] >= cost[resource]);
}

export function molecularFabricationMultiplier(completedTechs: readonly string[],
  data: { getMolecularFabricationCostMultiplier(): number }): number {
  return completedTechs.includes('molecular_fabrication')
    ? data.getMolecularFabricationCostMultiplier() : 1;
}

/** Assign aggregate rounding to entries without creating or destroying paid/refundable units. */
export function quoteMercuryPaymentEntries(charges: readonly Readonly<ResourceStore>[],
  multiplier = 1): Readonly<ResourceStore>[] {
  let previous: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
  return charges.map((_, index) => {
    const cumulative = quoteMercuryPayment(charges.slice(0, index + 1), multiplier);
    const payment = Object.freeze({
      commonOre: cumulative.commonOre - previous.commonOre,
      rareMetals: cumulative.rareMetals - previous.rareMetals,
      polarVolatiles: cumulative.polarVolatiles - previous.polarVolatiles,
    });
    previous = cumulative;
    return payment;
  });
}
