import { describe, expect, it } from 'vitest';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE, VENUS_SHADE_PANELS_REQUIRED }
  from '../../systems/dyson.config';
import { settleDysonAnnualFunding } from './dyson-annual-funding.reducer';

const tuning = preparedColonizationContracts.dysonFunding;
const replenishmentTargets = tuning.replenishmentTargets;
const stock = { commonOre: 1_006, rareMetals: 302, polarVolatiles: 100 };

describe('atomic Dyson annual funding', () => {
  it('funds new production above every replenishment target and debits once', () => {
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000, launchCapacity: 4_000_000_000_000,
      cmeLoss: 0, currentPanelCount: 0, currentBacklog: 0, requiredAllocatedPanels: 0, tier: 'basic',
      resources: stock, availableResources: stock, replenishmentTargets, tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      result: { panelCount: 4_000_000_000_000, panelsAwaitingLaunch: 0,
        coveragePercent: 4_000_000_000_000 / TOTAL_PANELS_FOR_FULL_COVERAGE * 100,
        payment: { commonOre: 6, rareMetals: 2, polarVolatiles: 0 } },
      resources: { commonOre: 1_000, rareMetals: 300, polarVolatiles: 100 },
    });
  });

  it('reaches full net coverage after producing panels borrowed for Venus infrastructure', () => {
    const requestedPanelCount = 4_000_000_000_000;
    const currentPanelCount = TOTAL_PANELS_FOR_FULL_COVERAGE
      + VENUS_SHADE_PANELS_REQUIRED - requestedPanelCount;
    const result = settleDysonAnnualFunding({
      requestedPanelCount, launchCapacity: requestedPanelCount,
      cmeLoss: 0, currentPanelCount, currentBacklog: 0,
      requiredAllocatedPanels: VENUS_SHADE_PANELS_REQUIRED, tier: 'basic',
      resources: stock, availableResources: stock, replenishmentTargets, tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      result: {
        panelCount: TOTAL_PANELS_FOR_FULL_COVERAGE + VENUS_SHADE_PANELS_REQUIRED,
        coveragePercent: 100,
        energyWatts: TOTAL_PANELS_FOR_FULL_COVERAGE * DYSON_ENERGY_PER_PANEL.basic,
      },
    });
  });

  it('uses the saved targets when limiting annual production', () => {
    const targets = { commonOre: 1_100, rareMetals: 400, polarVolatiles: 100 };
    const resources = { commonOre: 1_106, rareMetals: 402, polarVolatiles: 100 };
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 8_000_000_000_000, launchCapacity: 8_000_000_000_000,
      cmeLoss: 0, currentPanelCount: 0, currentBacklog: 0, requiredAllocatedPanels: 0, tier: 'basic',
      resources, availableResources: resources, replenishmentTargets: targets, tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      result: { panelCount: 4_000_000_000_000,
        payment: { commonOre: 6, rareMetals: 2, polarVolatiles: 0 } },
      resources: targets,
    });
  });

  it('rejects targets below the authored minimums', () => {
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000, launchCapacity: 4_000_000_000_000,
      cmeLoss: 0, currentPanelCount: 0, currentBacklog: 0, requiredAllocatedPanels: 0, tier: 'basic',
      resources: stock, availableResources: stock,
      replenishmentTargets: { ...replenishmentTargets, commonOre: 999 }, tuning,
    });

    expect(result).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('keeps already-funded backlog moving while targets block new panels', () => {
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000, launchCapacity: 4_000_000_000_000,
      cmeLoss: 0, currentPanelCount: 10_000_000_000, currentBacklog: 4_000_000_000_000,
      requiredAllocatedPanels: 0,
      tier: 'basic', resources: { ...stock, polarVolatiles: 99 },
      availableResources: { ...stock, polarVolatiles: 99 }, replenishmentTargets, tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      result: { panelCount: 4_010_000_000_000, panelsAwaitingLaunch: 0,
        payment: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } },
      resources: { commonOre: 1_006, rareMetals: 302, polarVolatiles: 99 },
    });
  });

  it('retains paid backlog when borrowed allocations are replaced at the coverage ceiling', () => {
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 0,
      launchCapacity: 0,
      cmeLoss: 0,
      currentPanelCount: TOTAL_PANELS_FOR_FULL_COVERAGE,
      currentBacklog: 7_000_000_000,
      requiredAllocatedPanels: 0,
      tier: 'basic',
      resources: stock,
      availableResources: stock,
      replenishmentTargets,
      tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      result: { panelCount: TOTAL_PANELS_FOR_FULL_COVERAGE, panelsAwaitingLaunch: 7_000_000_000 },
    });
  });

  it('does not fund new panels when any replenishment target is breached', () => {
    const resources = { commonOre: 2_000, rareMetals: 1_000, polarVolatiles: 99 };
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000, launchCapacity: 4_000_000_000_000,
      cmeLoss: 0, currentPanelCount: 0, currentBacklog: 0, requiredAllocatedPanels: 0, tier: 'basic',
      resources, availableResources: resources, replenishmentTargets, tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      result: { panelCount: 0, panelsAwaitingLaunch: 0,
        payment: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } },
      resources,
    });
  });

  it('preserves reserved Mercury stock while spending only the available excess', () => {
    const result = settleDysonAnnualFunding({
      requestedPanelCount: 4_000_000_000_000, launchCapacity: 4_000_000_000_000,
      cmeLoss: 0, currentPanelCount: 0, currentBacklog: 0, requiredAllocatedPanels: 0, tier: 'basic',
      resources: { commonOre: 2_000, rareMetals: 1_000, polarVolatiles: 200 },
      availableResources: stock, replenishmentTargets, tuning,
    });

    expect(result).toMatchObject({
      status: 'ready',
      resources: { commonOre: 1_994, rareMetals: 998, polarVolatiles: 200 },
    });
  });
});
