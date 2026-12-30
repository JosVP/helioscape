import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ColonizationPlanetDefinition, MercuryBuilding, MercuryComponent, ResourceStore } from '@app/core/models';
import { marsColonization, preparedColonizationContracts, venusColonization } from '@app/core/testing/colonization-test-data';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';

const cost: ResourceStore = { commonOre: 20, rareMetals: 10, polarVolatiles: 1 };
const building: MercuryBuilding = {
  id: 'factory', displayName: 'Factory', description: '', category: 'buildings',
  cost, energyDrawGw: 0, buildTimeYears: 2, repeatable: true, maxInstances: null,
  unlockCondition: null, placementRule: 'flat', effects: [],
};
const component: MercuryComponent = {
  id: 'odn', displayName: 'ODN', description: '', cost, buildTimeYears: 2,
  unlockCondition: null, maxInstances: null, targetEffect: 'odn',
};

describe('global material quotes at root confirmation', () => {
  let game: GameStateService;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getAllPlanets: () => [],
        getAllColonizationPlanets: () => [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[],
        getColonizationShared: () => ({ developmentStages: [] }),
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getMolecularFabricationCostMultiplier: () => 0.9,
        getMercuryBuilding: () => building,
        getMercuryComponent: () => component,
      } },
    ] });
    game = TestBed.inject(GameStateService);
    game.reset();
    game.updateMercuryResources({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 });
  });
  afterEach(() => TestBed.resetTestingModule());

  it('rejects an old selection after research without a debit or queue insertion', () => {
    const old = game.quoteMercuryPayment(cost);
    game.unlockTech('molecular_fabrication');
    const before = game.mercuryResources();
    expect(game.commitMercuryComponentOrder({ id: 'stale', componentId: 'odn', targetPlanet: 'mars',
      paidCost: old, progressYears: 0, totalYears: 2 })).toBe(false);
    expect(game.mercuryResources()).toBe(before);
    expect(game.mercuryBuildQueue()).toEqual([]);
    const quote = game.quoteMercuryPayment(cost);
    expect(quote).toEqual({ commonOre: 18, rareMetals: 9, polarVolatiles: 1 });
    expect(game.commitMercuryComponentOrder({ id: 'fresh', componentId: 'odn', targetPlanet: 'mars',
      paidCost: quote, progressYears: 0, totalYears: 2 })).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 82, rareMetals: 91, polarVolatiles: 99 });
    expect(game.mercuryBuildQueue()[0]?.paidCost).toEqual(quote);
  });

  it('discounts protection charges with their base and preserves reserved stock', () => {
    game.unlockTech('molecular_fabrication');
    const charges = [{ commonOre: 10, rareMetals: 1.1 }, { commonOre: 1, rareMetals: 0.1 }];
    const quote = game.quoteMercuryPayment(charges);
    expect(quote).toEqual({ commonOre: 10, rareMetals: 2, polarVolatiles: 0 });
    game.setResourceReservation('commonOre', 91);
    const before = game.mercuryResources();
    expect(game.payMercuryPayment(charges, quote)).toBe(false);
    expect(game.mercuryResources()).toBe(before);
    game.setResourceReservation('commonOre', 90);
    expect(game.payMercuryPayment(charges, quote)).toBe(true);
    expect(game.mercuryAvailableResources().commonOre).toBe(0);
    expect(game.colonization().annualResourceLedger?.oneTimePurchases).toEqual(quote);
  });

  it('refunds the original payment, never a newly discounted replacement', () => {
    expect(game.commitMercuryComponentOrder({ id: 'old-paid', componentId: 'odn', targetPlanet: 'mars',
      paidCost: cost, progressYears: 0, totalYears: 2 })).toBe(true);
    game.unlockTech('molecular_fabrication');
    expect(game.mercuryBuildQueue()[0]?.paidCost).toEqual(cost);
    expect(game.cancelMercuryQueueEntry('old-paid')).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 });
  });

  it('requires placement quote equality and refunds the accepted discounted cost', () => {
    game.unlockTech('molecular_fabrication');
    const placed = { id: 'factory-1', buildingId: 'factory', col: 0, row: 0,
      paidCost: cost, status: 'building' as const, buildProgressYears: 0, totalBuildYears: 2 };
    expect(game.placeMercuryBuilding(placed)).toBe(false);
    const quote = game.quoteMercuryPayment(cost);
    expect(game.placeMercuryBuilding({ ...placed, paidCost: quote })).toBe(true);
    expect(game.cancelMercuryBuilding(placed.id)).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 });
  });
});
