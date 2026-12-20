import { describe, expect, it } from 'vitest';
import { isDysonPanelFundingResult } from '../../models/colonization-dyson-funding.validation';
import { fundDysonPanelProduction } from './colonization-dyson-funding';

const targets = { commonOre: 1_000, rareMetals: 300, polarVolatiles: 100 };
const costPerFourTrillionPanels = { commonOre: 6, rareMetals: 2 };

describe('approved Dyson material budget', () => {
  it('funds new panel output only from resources above every replenishment target', () => {
    const resources = { commonOre: 1_006, rareMetals: 302, polarVolatiles: 100 };
    const result = fundDysonPanelProduction({
      requestedPanelCount: 4_000_000_000_000,
      resources,
      replenishmentTargets: targets,
      costPerFourTrillionPanels,
    });
    expect(result).toEqual({
      status: 'ready',
      requestedPanelCount: 4_000_000_000_000,
      fundedPanelCount: 4_000_000_000_000,
      stoppedForReplenishmentTarget: false,
      payment: { commonOre: 6, rareMetals: 2, polarVolatiles: 0 },
      remainingResources: targets,
    });
    expect(resources).toEqual({ commonOre: 1_006, rareMetals: 302, polarVolatiles: 100 });
    expect(isDysonPanelFundingResult(result)).toBe(true);
  });

  it('caps funded panel output at the scarcer material budget and rounds once per resource', () => {
    const result = fundDysonPanelProduction({
      requestedPanelCount: 4_000_000_000_000,
      resources: { commonOre: 1_003, rareMetals: 301, polarVolatiles: 100 },
      replenishmentTargets: targets,
      costPerFourTrillionPanels,
    });
    expect(result).toMatchObject({
      status: 'ready',
      fundedPanelCount: 2_000_000_000_000,
      payment: { commonOre: 3, rareMetals: 1, polarVolatiles: 0 },
    });
  });

  it('stops all production when any replenishment target is breached', () => {
    const result = fundDysonPanelProduction({
      requestedPanelCount: 10,
      resources: { commonOre: 5_000, rareMetals: 5_000, polarVolatiles: 99 },
      replenishmentTargets: targets,
      costPerFourTrillionPanels,
    });
    expect(result).toMatchObject({
      status: 'ready',
      fundedPanelCount: 0,
      stoppedForReplenishmentTarget: true,
      payment: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      remainingResources: { commonOre: 5_000, rareMetals: 5_000, polarVolatiles: 99 },
    });
  });

  it('charges at least one unit per positive-cost resource for any funded panels', () => {
    const result = fundDysonPanelProduction({
      requestedPanelCount: 1,
      resources: { commonOre: 1_001, rareMetals: 301, polarVolatiles: 100 },
      replenishmentTargets: targets,
      costPerFourTrillionPanels,
    });
    expect(result).toMatchObject({
      status: 'ready',
      fundedPanelCount: 1,
      payment: { commonOre: 1, rareMetals: 1, polarVolatiles: 0 },
    });
  });

  it('rejects fractional values and never mutates the supplied budget', () => {
    const query = {
      requestedPanelCount: 1.5,
      resources: { commonOre: 10, rareMetals: 10, polarVolatiles: 10 },
      replenishmentTargets: targets,
      costPerFourTrillionPanels,
    };
    expect(fundDysonPanelProduction(query)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(query.resources).toEqual({ commonOre: 10, rareMetals: 10, polarVolatiles: 10 });
  });
});
