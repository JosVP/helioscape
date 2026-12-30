import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ColonizationPlanetDefinition, MercuryQueueEntry, PlacedBuilding, ResourceStore } from '@app/core/models';
import { marsColonization, preparedColonizationContracts, venusColonization } from '@app/core/testing/colonization-test-data';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';

const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
const zero: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

describe('Mercury queue state facade', () => {
  let state: GameStateService;
  let authoredCost: ResourceStore;

  beforeEach(() => {
    authoredCost = { commonOre: 6, rareMetals: 5, polarVolatiles: 2 };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      GameStateService,
      { provide: DataService, useValue: {
        getAllPlanets: () => [],
        getAllColonizationPlanets: () => definitions,
        getColonizationShared: () => ({ developmentStages: [] }),
        getColonizationContractDefinitions: () => preparedColonizationContracts,
        getMercuryBuilding: () => ({ cost: authoredCost, maxInstances: null, unlockCondition: null }),
      } },
    ] });
    state = TestBed.inject(GameStateService);
    state.reset();
  });

  it('charges captured placement cost atomically against unreserved stock', () => {
    state.updateMercuryResources({ commonOre: 10, rareMetals: 5, polarVolatiles: 2 });
    state.setResourceReservation('commonOre', 4);
    const building: PlacedBuilding = {
      id: 'factory-1', buildingId: 'factory', col: 10, row: 10,
      paidCost: { commonOre: 7, rareMetals: 5, polarVolatiles: 2 },
      status: 'building', buildProgressYears: 0, totalBuildYears: 3,
    };

    expect(state.placeMercuryBuilding(building)).toBe(false);
    expect(state.mercuryResources()).toEqual({ commonOre: 10, rareMetals: 5, polarVolatiles: 2 });
    expect(state.mercuryBuildings()).toEqual([]);

    const affordable = { ...building, paidCost: { ...building.paidCost, commonOre: 6 } };
    expect(state.placeMercuryBuilding(affordable)).toBe(true);
    expect(state.mercuryResources()).toEqual({ commonOre: 4, rareMetals: 0, polarVolatiles: 0 });
    expect(state.mercuryAvailableResources()).toEqual(zero);
    expect(state.mercuryBuildings()).toEqual([affordable]);
    expect(state.colonization().annualResourceLedger?.oneTimePurchases)
      .toEqual({ commonOre: 6, rareMetals: 5, polarVolatiles: 2 });
    expect(state.serialise().mercuryBuildings[0]?.paidCost).toEqual(affordable.paidCost);
  });

  it('refunds exact costs only for unstarted standalone orders and construction', () => {
    const cost: ResourceStore = { commonOre: 5, rareMetals: 2, polarVolatiles: 1 };
    authoredCost = cost;
    state.updateMercuryResources({ commonOre: 20, rareMetals: 10, polarVolatiles: 5 });
    state.updateMercuryResources({ commonOre: -cost.commonOre, rareMetals: -cost.rareMetals,
      polarVolatiles: -cost.polarVolatiles });
    const waiting: MercuryQueueEntry = { id: 'waiting', componentId: 'odn', targetPlanet: 'mars',
      paidCost: cost, progressYears: 0, totalYears: 2 };
    const started: MercuryQueueEntry = { ...waiting, id: 'started', progressYears: 1 / 12 };
    const project: MercuryQueueEntry = { ...waiting, id: 'project-part', targetPlanet: 'venus',
      projectId: 'cloud-1', projectKind: 'cloud_settlement' };
    state.enqueueMercuryComponent(waiting);
    state.enqueueMercuryComponent(started);
    state.enqueueMercuryComponent(project);
    const beforeRefund = state.mercuryResources();

    expect(state.cancelMercuryQueueEntry('waiting')).toBe(true);
    expect(state.mercuryResources()).toEqual({
      commonOre: beforeRefund.commonOre + cost.commonOre,
      rareMetals: beforeRefund.rareMetals + cost.rareMetals,
      polarVolatiles: beforeRefund.polarVolatiles + cost.polarVolatiles,
    });
    expect(state.cancelMercuryQueueEntry('started')).toBe(false);
    expect(state.cancelMercuryQueueEntry('project-part')).toBe(false);
    expect(state.mercuryBuildQueue().map(entry => entry.id)).toEqual(['started', 'project-part']);

    const building: PlacedBuilding = {
      id: 'unstarted-factory', buildingId: 'factory', col: 1, row: 1,
      paidCost: cost, status: 'building', buildProgressYears: 0, totalBuildYears: 3,
    };
    expect(state.placeMercuryBuilding(building)).toBe(true);
    const beforeBuildingRefund = state.mercuryResources();
    expect(state.cancelMercuryBuilding(building.id)).toBe(true);
    expect(state.mercuryResources()).toEqual({
      commonOre: beforeBuildingRefund.commonOre + cost.commonOre,
      rareMetals: beforeBuildingRefund.rareMetals + cost.rareMetals,
      polarVolatiles: beforeBuildingRefund.polarVolatiles + cost.polarVolatiles,
    });
    expect(state.cancelMercuryBuilding(building.id)).toBe(false);
  });

  it('refunds a whole unstarted normal package order and never cancels started siblings', () => {
    const first: MercuryQueueEntry = { id: 'normal-a', componentId: 'odn', targetPlanet: 'mars',
      paidCost: { commonOre: 3, rareMetals: 1, polarVolatiles: 0 },
      progressYears: 0, totalYears: 2, orderId: 'normal-order' };
    const second: MercuryQueueEntry = { id: 'normal-b', componentId: 'odn', targetPlanet: 'mars',
      paidCost: { commonOre: 4, rareMetals: 0, polarVolatiles: 2 },
      progressYears: 0, totalYears: 2, orderId: 'normal-order' };
    state.updateMercuryResources({ commonOre: 20, rareMetals: 10, polarVolatiles: 5 });
    state.updateMercuryResources({ commonOre: -7, rareMetals: -1, polarVolatiles: -2 });
    state.enqueueMercuryComponent(first);
    state.enqueueMercuryComponent(second);
    const beforeRefund = state.mercuryResources();

    expect(state.cancelMercuryQueueEntry(first.id)).toBe(true);
    expect(state.mercuryBuildQueue()).toEqual([]);
    expect(state.mercuryResources()).toEqual({
      commonOre: beforeRefund.commonOre + 7,
      rareMetals: beforeRefund.rareMetals + 1,
      polarVolatiles: beforeRefund.polarVolatiles + 2,
    });

    state.enqueueMercuryComponent(first);
    state.enqueueMercuryComponent(second);
    state.advanceMercuryBuildProgress();
    expect(state.mercuryBuildQueue().map(item => item.orderStarted)).toEqual([true, true]);
    expect(state.cancelMercuryQueueEntry(second.id)).toBe(false);
    expect(state.mercuryBuildQueue()).toHaveLength(2);
  });
});
