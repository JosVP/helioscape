import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DataService } from '../../services/data.service';
import { DebugService } from '../../services/debug.service';
import { EventBusService } from '../../services/event-bus.service';
import { GameStateService } from '../../services/game-state.service';
import { createOrdinarySettlementTestRecord } from '../../testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { settleDysonAnnualFunding } from '../../services/game-state/dyson-annual-funding.reducer';
import { buildColonizationAnnualInput } from './colonization-annual-input';
import { settleColonizationAnnualEconomy } from './colonization-annual-economy';
import { processColonizationYear } from './colonization-year-processor';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('shared annual Mercury claims', () => {
  it('commits annual imports before Dyson through root state and reduces funded panel output', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const settlement = createOrdinarySettlementTestRecord('mars', { population: 100_000_000 });
    const current = game.colonization();
    game.setColonizationState({ ...current,
      mars: { ...current.mars, settlements: { [settlement.id]: settlement } } });

    const previewResources = { commonOre: 1_000_000, rareMetals: 1_000_000, polarVolatiles: 1_000_000 };
    game.updateMercuryResources({
      commonOre: previewResources.commonOre - game.mercuryResources().commonOre,
      rareMetals: previewResources.rareMetals - game.mercuryResources().rareMetals,
      polarVolatiles: previewResources.polarVolatiles - game.mercuryResources().polarVolatiles,
    });
    const year = game.gameYear() + 1;
    const previewInput = buildColonizationAnnualInput(game.colonization(), year, data, game.terraforming(),
      game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!previewInput) throw new Error('Expected annual colony input');
    const preview = settleColonizationAnnualEconomy(previewInput.query);
    if (preview.status !== 'ready') throw new Error('Expected funded annual import preview');
    expect(preview.payment.commonOre).toBeGreaterThan(
      preparedColonizationContracts.dysonFunding.costPerFourTrillionPanels.basic.commonOre);

    const targets = preparedColonizationContracts.dysonFunding.replenishmentTargets;
    const batchCost = preparedColonizationContracts.dysonFunding.costPerFourTrillionPanels.basic;
    const stockAfterPlannedImports = {
      commonOre: targets.commonOre + preview.payment.commonOre + batchCost.commonOre,
      rareMetals: targets.rareMetals + preview.payment.rareMetals + 100,
      polarVolatiles: targets.polarVolatiles + preview.payment.polarVolatiles,
    };
    const startingStock = game.mercuryResources();
    game.updateMercuryResources({
      commonOre: stockAfterPlannedImports.commonOre - startingStock.commonOre,
      rareMetals: stockAfterPlannedImports.rareMetals - startingStock.rareMetals,
      polarVolatiles: stockAfterPlannedImports.polarVolatiles - startingStock.polarVolatiles,
    });
    game.beginAnnualMercuryAccounting(year);
    const input = buildColonizationAnnualInput(game.colonization(), year, data, game.terraforming(),
      game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!input) throw new Error('Expected canonical annual colony input');
    const funding = settleColonizationAnnualEconomy(input.query);
    if (funding.status !== 'ready') throw new Error('Expected canonical annual funding');
    expect(funding.payment).toEqual(preview.payment);

    const noColonyClaim = settleDysonAnnualFunding({
      requestedPanelCount: 12_000_000_000_000,
      launchCapacity: 12_000_000_000_000,
      cmeLoss: 0,
      currentPanelCount: 0,
      currentBacklog: 0,
      requiredAllocatedPanels: 0,
      tier: 'basic',
      resources: stockAfterPlannedImports,
      availableResources: stockAfterPlannedImports,
      replenishmentTargets: preparedColonizationContracts.dysonFunding.replenishmentTargets,
      tuning: preparedColonizationContracts.dysonFunding,
    });
    if (noColonyClaim.status !== 'ready') throw new Error('Expected no-claim Dyson preview');
    expect(game.commitColonizationAnnualSettlement(input, funding)).toBe(true);
    expect(game.mercuryResources()).toEqual({
      commonOre: targets.commonOre + batchCost.commonOre,
      rareMetals: targets.rareMetals + 100,
      polarVolatiles: targets.polarVolatiles,
    });
    const resourcesAfterImports = game.mercuryResources();
    const ledgerAfterImports = game.colonization().annualResourceLedger;
    expect(game.commitColonizationAnnualSettlement(input, funding)).toBe(false);
    expect(game.mercuryResources()).toBe(resourcesAfterImports);
    expect(game.colonization().annualResourceLedger).toBe(ledgerAfterImports);

    const actual = game.commitDysonAnnualFunding({
      requestedPanelCount: 12_000_000_000_000,
      launchCapacity: 12_000_000_000_000,
      cmeLoss: 0,
    }, year);
    expect(noColonyClaim.result.panelCount).toBeGreaterThan(actual.panelCount);
    expect(actual.panelCount).toBe(4_000_000_000_000);
    const annualLedger = game.colonization().annualResourceLedger;
    if (!annualLedger) throw new Error('Expected annual Mercury ledger');
    expect(annualLedger.colonyImports.commonOre).toBe(funding.payment.commonOre);
    for (const result of funding.planets) {
      expect(annualLedger.colonyImportedTonnesByPlanet[result.planetId]).toEqual(result.imported);
      expect(annualLedger.colonyUnmetTonnesByPlanet[result.planetId]).toEqual(result.unmet);
    }
    expect(game.colonization().annualResourceLedger?.dysonMaterials).toEqual(actual.payment);
  });

  it('settles each skipped year once across save hydration', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const debug = TestBed.inject(DebugService);
    const eventBus = TestBed.inject(EventBusService);
    const settlement = createOrdinarySettlementTestRecord('mars', { population: 100_000_000 });
    const firstYear = game.gameYear() + 1;
    const current = game.colonization();
    game.setColonizationState({
      ...current,
      mars: { ...current.mars, settlements: { [settlement.id]: settlement } },
    });
    game.updateMercuryResources({ commonOre: 1_000_000, rareMetals: 1_000_000, polarVolatiles: 1_000_000 });

    for (const year of [firstYear, firstYear + 1, firstYear + 2]) {
      const before = game.mercuryResources();
      processColonizationYear(game, data, debug, eventBus, year, game.terraforming(),
        game.europaState(), game.completedTechs());
      const dyson = game.commitDysonAnnualFunding({
        requestedPanelCount: 4_000_000_000_000,
        launchCapacity: 4_000_000_000_000,
        cmeLoss: 0,
      }, year);
      const after = game.mercuryResources();
      const ledger = game.colonization().annualResourceLedger;
      if (!ledger) throw new Error('Expected processed-year Mercury ledger');
      expect(ledger.year).toBe(year);
      expect(ledger.dysonMaterials).toEqual(dyson.payment);
      expect(after.commonOre).toBe(before.commonOre - ledger.colonyImports.commonOre - dyson.payment.commonOre);
      expect(after.rareMetals).toBe(before.rareMetals - ledger.colonyImports.rareMetals - dyson.payment.rareMetals);
      expect(after.polarVolatiles).toBe(before.polarVolatiles - ledger.colonyImports.polarVolatiles
        - dyson.payment.polarVolatiles);

      const snapshot = game.serialise();
      snapshot.gameYear = year;
      game.reset();
      game.hydrate(snapshot);
    }

    const lastYear = firstYear + 2;
    const resourcesAfterCatchUp = game.mercuryResources();
    expect(() => processColonizationYear(game, data, debug, eventBus, lastYear,
      game.terraforming(), game.europaState(), game.completedTechs()))
      .toThrow(`Colonization annual settlement became stale in year ${lastYear}`);
    expect(game.mercuryResources()).toEqual(resourcesAfterCatchUp);
  });
});
