import { describe, expect, it } from 'vitest';
import type { ColonizationAnnualEconomyQuery } from '../../models/colonization-annual-economy.model';
import type { ColonizationAnnualInput } from './colonization-annual-input';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { createColonizationPlanetTestState } from '../../testing/colonization-state-test-fixtures';
import { applyColonizationAnnualSettlement } from '../../services/game-state/colonization-annual-settlement.reducer';
import { settleDysonAnnualFunding } from '../../services/game-state/dyson-annual-funding.reducer';
import { settleColonizationAnnualEconomy } from './colonization-annual-economy';
import { createInitialOuterResearchOutposts } from '../../models/colonization-outpost-world';

const resources = { commonOre: 2_000, rareMetals: 600, polarVolatiles: 100 };
const conversions = {
  foodTonnesPerCommonOre: 100_000,
  mineralsTonnesPerCommonOre: 36_000,
  componentsTonnesPerCommonOre: 6_000,
  foodPolarVolatilesFractionBeforeFusionDrives: 0.05,
  foodPolarVolatilesFractionAfterFusionDrives: 0.005,
};

function makeInput(foodDemand: number): ColonizationAnnualInput {
  const state = {
    mars: createColonizationPlanetTestState('mars'),
    venus: createColonizationPlanetTestState('venus'),
    earthSettlerPool: {
      availableSettlers: 0,
      allocations: [],
      firstUnlockYear: null,
      lastGrantYear: null,
    },
    annualResourceLedger: null,
    outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
  };
  const query: ColonizationAnnualEconomyQuery = {
    year: 2034,
    planets: [
      { planetId: 'mars', annualProduction: { food: 0, minerals: 0, components: 0 },
        annualConsumption: { food: foodDemand, minerals: 0, components: 0 },
        reserveStock: { food: 0, minerals: 0, components: 0 } },
      { planetId: 'venus', annualProduction: { food: 0, minerals: 0, components: 0 },
        annualConsumption: { food: 0, minerals: 0, components: 0 },
        reserveStock: { food: 0, minerals: 0, components: 0 } },
    ],
    availableResources: resources,
    reserveCapacityConsumptionRatio: 1.2,
    conversions,
    fusionDrivesUnlocked: false,
  };
  return {
    basisState: state,
    basisResources: resources,
    basisAvailableResources: resources,
    query,
    stateAfterProductionCredit: state,
    growthCandidates: [],
  };
}

function runDyson(resourcesAfterImports: ColonizationAnnualInput['basisResources']): number {
  const result = settleDysonAnnualFunding({
    requestedPanelCount: 4_000_000_000_000,
    launchCapacity: 4_000_000_000_000,
    cmeLoss: 0,
    currentPanelCount: 0,
    currentBacklog: 0,
    requiredAllocatedPanels: 0,
    tier: 'basic',
    resources: resourcesAfterImports,
    availableResources: resourcesAfterImports,
    replenishmentTargets: preparedColonizationContracts.dysonFunding.replenishmentTargets,
    tuning: preparedColonizationContracts.dysonFunding,
  });
  if (result.status !== 'ready') throw new Error('Expected Dyson funding result');
  return result.result.panelCount;
}

describe('shared annual Mercury claims', () => {
  it('lets funded colony imports reduce Dyson output before replenishment targets', () => {
    const input = makeInput(100_000_000);
    const annual = settleColonizationAnnualEconomy(input.query);
    if (annual.status !== 'ready') throw new Error('Expected colony import result');
    expect(annual.payment.commonOre).toBe(1_000);

    const committed = applyColonizationAnnualSettlement(input.basisState, resources, resources, input, annual);
    expect(committed.applied).toBe(true);
    expect(runDyson(committed.resources)).toBe(0);
    expect(runDyson(resources)).toBe(4_000_000_000_000);
  });
});
