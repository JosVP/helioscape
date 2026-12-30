import { describe, expect, it } from 'vitest';
import { fundDysonPanelProduction } from './colonization-dyson-funding';
import { getColonizationImportCost } from './colonization-imports';
import { allocateColonizationRoutineImports } from './colonization-import-funding';

const conversions = {
  foodTonnesPerCommonOre: 10, mineralsTonnesPerCommonOre: 10, componentsTonnesPerCommonOre: 10,
  foodPolarVolatilesFractionBeforeFusionDrives: 0.05,
  foodPolarVolatilesFractionAfterFusionDrives: 0.01,
};

describe('Molecular Fabrication recurring payment precision', () => {
  it('discounts raw import and transport charges before ceiling, never rounded currency', () => {
    const query = { deficitsTonnes: { food: 0, minerals: 21, components: 0 },
      fusionDrivesUnlocked: false, conversions };
    expect(getColonizationImportCost(query)).toMatchObject({ status: 'ready', cost: { commonOre: 3 } });
    expect(getColonizationImportCost(query, 0.9)).toMatchObject({ status: 'ready', cost: { commonOre: 2 } });
  });

  it('rounds once across the complete shared annual payment and keeps invoice totals equal', () => {
    const result = allocateColonizationRoutineImports({ year: 300, paymentMultiplier: 0.9,
      bills: [
        { planetId: 'mars', requestedTonnes: { food: 0, minerals: 10, components: 0 } },
        { planetId: 'venus', requestedTonnes: { food: 0, minerals: 90, components: 0 } },
      ],
      availableResources: { commonOre: 9, rareMetals: 0, polarVolatiles: 0 },
      fusionDrivesUnlocked: false, conversions,
    });
    expect(result).toMatchObject({ status: 'ready', payment: { commonOre: 9 },
      remainingResources: { commonOre: 0 } });
    if (result.status !== 'ready') throw new Error('Expected funded invoice');
    expect(result.invoices.map(item => item.importedTonnes.minerals)).toEqual([10, 90]);
    expect(result.invoices.reduce((sum, item) => sum + item.payment.commonOre, 0)).toBe(9);
  });

  it('funds new Dyson panels at the discounted rational price while protecting all targets', () => {
    const query = { requestedPanelCount: 4_000_000_000_000,
      resources: { commonOre: 10, rareMetals: 10, polarVolatiles: 1 },
      replenishmentTargets: { commonOre: 1, rareMetals: 1, polarVolatiles: 1 },
      costPerFourTrillionPanels: { commonOre: 10, rareMetals: 10 } };
    expect(fundDysonPanelProduction(query, 0.9)).toMatchObject({ status: 'ready',
      fundedPanelCount: query.requestedPanelCount, payment: { commonOre: 9, rareMetals: 9 } });
    expect(fundDysonPanelProduction({ ...query, resources: { ...query.resources, polarVolatiles: 0 } }, 0.9))
      .toMatchObject({ status: 'ready', fundedPanelCount: 0 });
  });

  it('retains a positive tiny Dyson material charge', () => {
    expect(fundDysonPanelProduction({ requestedPanelCount: 1,
      resources: { commonOre: 1, rareMetals: 1, polarVolatiles: 0 },
      replenishmentTargets: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      costPerFourTrillionPanels: { commonOre: 10, rareMetals: 10 } }, 0.9))
      .toMatchObject({ status: 'ready', payment: { commonOre: 1, rareMetals: 1 } });
  });
});
