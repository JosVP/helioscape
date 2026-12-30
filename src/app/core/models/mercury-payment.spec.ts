import { describe, expect, it } from 'vitest';
import { quoteMercuryPayment, quoteMercuryPaymentEntries } from './mercury-payment';

describe('global Mercury payment quotes', () => {
  it('discounts every resource, combining all charges before one ceiling', () => {
    expect(quoteMercuryPayment([
      { commonOre: 1.1, rareMetals: 20, polarVolatiles: 0.01 },
      { commonOre: 0.1, rareMetals: 1, polarVolatiles: 0.01 },
    ], 0.9)).toEqual({ commonOre: 2, rareMetals: 19, polarVolatiles: 1 });
  });
  it('does not create binary floating point overcharges or free positive charges', () => {
    expect(quoteMercuryPayment({ commonOre: 100, rareMetals: 0.0001 }, 0.9))
      .toEqual({ commonOre: 90, rareMetals: 1, polarVolatiles: 0 });
    expect(quoteMercuryPayment({ commonOre: 10 / 9 }, 0.9).commonOre).toBe(2);
    expect(quoteMercuryPayment({ commonOre: 1.25 }, 0.8).commonOre).toBe(1);
  });
  it('allocates grouped rounding without inflating the total paid cost', () => {
    const costs = [{ commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      { commonOre: 8, rareMetals: 0, polarVolatiles: 0 }];
    expect(quoteMercuryPaymentEntries(costs, 0.9).map(item => item.commonOre)).toEqual([1, 1, 7]);
  });
  it('rejects invalid costs and overflow instead of partially debiting', () => {
    expect(() => quoteMercuryPayment({ commonOre: -1 })).toThrow(RangeError);
    expect(() => quoteMercuryPayment([{ commonOre: Number.MAX_SAFE_INTEGER },
      { commonOre: 1 }])).toThrow(RangeError);
    expect(() => quoteMercuryPayment({}, 0)).toThrow(RangeError);
  });
});
