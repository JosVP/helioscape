import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MercuryBuilding, MercuryMapData, ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryPlacementService } from './mercury-placement.service';

const resources: ResourceStore = { commonOre: 100, rareMetals: 100, polarVolatiles: 100 };
const baseBuilding: MercuryBuilding = {
  id: 'solar_array',
  displayName: 'Solar Array',
  description: 'Test solar array',
  category: 'buildings',
  cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
  energyDrawGw: -8,
  buildTimeYears: 2,
  repeatable: true,
  maxInstances: null,
  unlockCondition: null,
  placementRule: 'flat',
  allowedSlotType: undefined,
  footprint: [[0, 0], [1, 0], [0, 1], [1, 1]],
  effects: [],
};

describe('MercuryPlacementService reserved sites', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup(building: MercuryBuilding, map: MercuryMapData): MercuryPlacementService {
    const data = {
      getMercuryMapData: vi.fn(() => map),
      getMercuryNoBuildZones: vi.fn(() => map.noBuildZones ?? []),
      getMercuryBuilding: vi.fn((id: string) => id === building.id ? building : undefined),
    };
    const gameState = {
      mercuryBuildings: signal([]).asReadonly(),
      mercuryAvailableResources: signal(resources).asReadonly(),
    };
    TestBed.configureTestingModule({ providers: [
      MercuryPlacementService,
      { provide: DataService, useValue: data },
      { provide: GameStateService, useValue: gameState },
    ] });
    return TestBed.inject(MercuryPlacementService);
  }

  function mapWithFusionSite(): MercuryMapData {
    return {
      gridCols: 128,
      gridRows: 128,
      terrainRules: [{ type: 'flat', rowMin: 0, rowMax: 127 }],
      craterOverrides: [{ colMin: 60, colMax: 67, rowMin: 90, rowMax: 96 }],
      noBuildZones: [{ colMin: 60, colMax: 67, rowMin: 90, rowMax: 96 }],
      slots: [{
        id: 'fusion_reactor', col: 63, row: 92, slotType: 'fusion_reactor',
        reserved: true, adjacentTo: [], startingZone: null,
      }],
      miningLocations: [],
      startingZones: [],
    };
  }

  it('rejects a solar array whose footprint overlaps a reserved site', () => {
    const service = setup(baseBuilding, mapWithFusionSite());

    const result = service.validate('solar_array', 62, 92, true);

    expect(result.valid).toBe(false);
    expect(result.reason).toBe('reserved_slot');
  });

  it('allows the matching fusion reactor on its dedicated crater site', () => {
    const fusion: MercuryBuilding = {
      ...baseBuilding,
      id: 'fusion_reactor',
      placementRule: 'crater',
      allowedSlotType: 'fusion_reactor',
    };
    const service = setup(fusion, mapWithFusionSite());

    const result = service.validate('fusion_reactor', 63, 92, true);

    expect(result.valid).toBe(true);
    expect(result.reason).toBeNull();
  });
});
