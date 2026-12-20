import { describe, expect, it } from 'vitest';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import type { FoundingEconomy } from './colonization-economy';
import { getFundedFoundingCost, quoteFundedFoundingEconomy } from './colonization-founding-support';

const economy: FoundingEconomy = {
  mercuryCost: { commonOre: 1_000, rareMetals: 100, polarVolatiles: 10 },
  baseMercuryCost: { commonOre: 1_000, rareMetals: 100, polarVolatiles: 10 },
  durationYears: 12, isAdjacent: true,
};

describe('funded founding support quote', () => {
  it('uses the authored first-year whole-tonne invoice', () => {
    const contracts = preparedColonizationContracts;
    const input = { residentCount: 10_000, settlementTier: 'pioneer' as const,
      supportTuning: contracts.foundingSupport,
      importConversions: contracts.importConversions, fusionDrivesUnlocked: false };
    const cost = getFundedFoundingCost(input);
    expect(cost).not.toBeNull();
    const quote = quoteFundedFoundingEconomy(economy, input);
    expect(quote).toEqual({ ...economy, mercuryCost: cost, baseMercuryCost: cost,
      isAdjacent: false });
    expect(quote?.durationYears).toBe(economy.durationYears);
    const developedCost = getFundedFoundingCost({ ...input, settlementTier: 'developed' });
    expect(developedCost?.commonOre).toBeGreaterThan(cost?.commonOre ?? 0);
  });

  it('rejects invalid counts instead of returning a free founding quote', () => {
    const contracts = preparedColonizationContracts;
    const invalid = { residentCount: 0, settlementTier: 'pioneer' as const,
      supportTuning: contracts.foundingSupport,
      importConversions: contracts.importConversions, fusionDrivesUnlocked: false };
    expect(getFundedFoundingCost(invalid)).toBeNull();
    expect(quoteFundedFoundingEconomy(economy, invalid)).toBeNull();
  });
});
