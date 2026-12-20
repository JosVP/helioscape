import { describe, expect, it } from 'vitest';
import economyJson from '../../../../../public/data/colonization/economy.json';
import { getFirstYearSupportCost } from './colonization-support';

const query = {
  residentCount: 10_000,
  settlementTier: 'pioneer',
  supportTuning: economyJson.foundingSupport,
  importConversions: economyJson.importConversions,
  fusionDrivesUnlocked: false,
};

describe('getFirstYearSupportCost', () => {
  it('aggregates first-year support tonnes and prices one complete invoice', () => {
    expect(getFirstYearSupportCost(query)).toEqual({
      status: 'ready',
      firstYearTonnes: { food: 4_000, minerals: 10_000, components: 3_000 },
      mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 },
    });
  });

  it('applies the authored settlement-tier cost multiplier', () => {
    const pioneer = getFirstYearSupportCost({ ...query, residentCount: 100_000 });
    const developed = getFirstYearSupportCost({ ...query, residentCount: 100_000,
      settlementTier: 'developed' });
    expect(pioneer.status).toBe('ready');
    expect(developed.status).toBe('ready');
    if (pioneer.status !== 'ready' || developed.status !== 'ready') return;
    expect(developed.mercuryCost.commonOre).toBeGreaterThan(pioneer.mercuryCost.commonOre);
  });

  it('uses the post-Fusion food surcharge without changing the shared ore invoice', () => {
    const before = getFirstYearSupportCost({ ...query, residentCount: 100_000_000 });
    const after = getFirstYearSupportCost({ ...query, residentCount: 100_000_000,
      fusionDrivesUnlocked: true });
    expect(before.status).toBe('ready');
    expect(after.status).toBe('ready');
    if (before.status !== 'ready' || after.status !== 'ready') return;
    expect(before.mercuryCost).toEqual({ commonOre: 8_178, rareMetals: 0, polarVolatiles: 20 });
    expect(after.mercuryCost).toEqual({ commonOre: 8_178, rareMetals: 0, polarVolatiles: 2 });
  });

  it.each([
    { ...query, residentCount: 0 },
    { ...query, settlementTier: 'terminator' },
    { ...query, supportTuning: { ...query.supportTuning, unapproved: true } },
    { ...query, importConversions: null },
    { ...query, fusionDrivesUnlocked: 1 },
  ])('rejects malformed or gated support inputs: %j', input => {
    expect(getFirstYearSupportCost(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects costs that exceed safe whole-unit Mercury accounting', () => {
    const supportTuning = { ...query.supportTuning, firstYearTonnesPerResident: {
      ...query.supportTuning.firstYearTonnesPerResident, food: Number.MAX_VALUE,
    } };
    expect(getFirstYearSupportCost({ ...query, residentCount: 2, supportTuning }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});
