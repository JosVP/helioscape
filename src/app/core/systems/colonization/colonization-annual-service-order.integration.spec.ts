import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryQueueEntry, ResourceStore } from '@app/core/models';
import { configureAnnualScenario } from './colonization-annual-equivalence.fixtures';

interface AnnualClaimOutcome {
  readonly resources: ResourceStore;
  readonly firstYearMiningRemainder: ResourceStore;
  readonly miningProduction: ResourceStore;
  readonly miningProductionRemainder: ResourceStore;
  readonly colonyImports: ResourceStore;
  readonly dysonMaterials: ResourceStore;
  readonly dysonMaterialsProcessed: boolean;
  readonly panelCount: number;
  readonly queue: MercuryQueueEntry[];
  readonly overdriveTiers: Record<string, 1 | 2>;
}

function runAnnualClaims(reverseServiceInitialization: boolean, includePrepaidFabrication: boolean): AnnualClaimOutcome {
  const { game, coordinator } = configureAnnualScenario(reverseServiceInitialization);
  game.hydrate({
    ...game.serialise(),
    mercuryResources: { commonOre: 2_400, rareMetals: 650, polarVolatiles: 150 },
    mercuryBuildingOverdriveTiers: { mining_outpost: 1, factory: 1 },
    mercuryBuildQueue: includePrepaidFabrication ? [{
      id: 'prepaid-fabrication',
      componentId: 'miner',
      targetPlanet: 'mercury',
      paidCost: { commonOre: 120, rareMetals: 40, polarVolatiles: 10 },
      progressYears: 2,
      totalYears: 10,
    }] : [],
  });

  game.advanceYear();
  TestBed.tick();

  const firstYearLedger = game.colonization().annualResourceLedger;
  if (!firstYearLedger) throw new Error('Expected first-year resource claims');
  const firstYearMiningRemainder = firstYearLedger.miningProductionRemainder;
  const save = game.serialise();
  game.reset();
  game.hydrate(save);
  TestBed.tick();
  coordinator.synchronize();
  game.advanceYear();
  TestBed.tick();

  const ledger = game.colonization().annualResourceLedger;
  if (!ledger) throw new Error('Expected second-year resource claims');
  return {
    resources: game.mercuryResources(),
    firstYearMiningRemainder,
    miningProduction: ledger.miningProduction,
    miningProductionRemainder: ledger.miningProductionRemainder,
    colonyImports: ledger.colonyImports,
    dysonMaterials: ledger.dysonMaterials,
    dysonMaterialsProcessed: ledger.dysonMaterialsProcessed,
    panelCount: game.dysonPanelCount(),
    queue: game.mercuryBuildQueue(),
    overdriveTiers: game.mercuryBuildingOverdriveTiers(),
  };
}

describe('colonization annual service initialization order', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('keeps scarce imports, overdrive, prepaid fabrication and Dyson claims identical', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const normalOrder = runAnnualClaims(false, false);
    const reversedOrder = runAnnualClaims(true, false);

    expect(normalOrder.colonyImports.commonOre).toBeGreaterThan(0);
    expect(Object.values(normalOrder.firstYearMiningRemainder).some(amount => amount > 0)).toBe(true);
    expect(Object.values(normalOrder.miningProductionRemainder).some(amount => amount > 0)).toBe(true);
    expect(Object.values(normalOrder.resources).every(Number.isSafeInteger)).toBe(true);
    expect(Object.values(normalOrder.dysonMaterials).some(amount => amount > 0)).toBe(true);
    expect(normalOrder.dysonMaterialsProcessed).toBe(true);
    expect(normalOrder.overdriveTiers).toEqual({ mining_outpost: 1, factory: 1 });
    expect(normalOrder).toEqual(reversedOrder);

    const normalOrderWithPrepaidFabrication = runAnnualClaims(false, true);
    const reversedOrderWithPrepaidFabrication = runAnnualClaims(true, true);
    expect(normalOrderWithPrepaidFabrication.queue).toContainEqual(expect.objectContaining({
      id: 'prepaid-fabrication',
      paidCost: { commonOre: 120, rareMetals: 40, polarVolatiles: 10 },
    }));
    expect(normalOrderWithPrepaidFabrication.dysonMaterialsProcessed).toBe(false);
    expect(normalOrderWithPrepaidFabrication).toEqual(reversedOrderWithPrepaidFabrication);
  });
});
