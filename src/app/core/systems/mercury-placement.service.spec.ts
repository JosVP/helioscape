import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MercuryBuilding, MercuryMapData, ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { quoteMercuryPayment } from '@app/core/models/mercury-payment';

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

  function setup(building: MercuryBuilding, map: MercuryMapData, completedTechs = signal<string[]>([])): MercuryPlacementService {
    const data = {
      getMercuryMapData: vi.fn(() => map),
      getMercuryNoBuildZones: vi.fn(() => map.noBuildZones ?? []),
      getMercuryBuilding: vi.fn((id: string) => (id === building.id ? building : undefined)),
      getMercuryMiningLocation: vi.fn((slotId: string) =>
        map.miningLocations.find((field) => field.slotId === slotId)
      ),
    };
    const gameState = {
      quoteMercuryPayment,
      mercuryBuildings: signal([]).asReadonly(),
      mercuryAvailableResources: signal(resources).asReadonly(),
      completedTechs: completedTechs.asReadonly(),
    };
    TestBed.configureTestingModule({
      providers: [
        MercuryPlacementService,
        { provide: DataService, useValue: data },
        { provide: GameStateService, useValue: gameState },
      ],
    });
    return TestBed.inject(MercuryPlacementService);
  }

  function mapWithFusionSite(): MercuryMapData {
    return {
      gridCols: 128,
      gridRows: 128,
      terrainRules: [{ type: 'flat', rowMin: 0, rowMax: 127 }],
      craterOverrides: [{ colMin: 60, colMax: 67, rowMin: 90, rowMax: 96 }],
      noBuildZones: [{ colMin: 60, colMax: 67, rowMin: 90, rowMax: 96 }],
      slots: [
        {
          id: 'fusion_reactor',
          col: 63,
          row: 92,
          slotType: 'fusion_reactor',
          reserved: true,
          adjacentTo: [],
          startingZone: null,
        },
      ],
      miningLocations: [],
      startingZones: [],
    };
  }

  it('rejects a solar array whose footprint overlaps a reserved site', () => {
    const service = setup(baseBuilding, mapWithFusionSite());

    const result = service.validate('solar_array', 62, 92, true);

    expect(result.valid).toBe(false);
    expect(result.reason).toBe('reserved_slot');
    expect(result.blockedTiles).toEqual([[63, 92]]);
  });

  it('permits the dedicated fusion reactor site only after the required research', () => {
    const completedTechs = signal<string[]>([]);
    const fusion: MercuryBuilding = {
      ...baseBuilding,
      id: 'fusion_reactor',
      unlockCondition: 'earth_fusion_science',
      placementRule: 'crater',
      allowedSlotType: 'fusion_reactor',
    };
    const service = setup(fusion, mapWithFusionSite(), completedTechs);

    expect(service.validate('fusion_reactor', 63, 92, true)).toMatchObject({
      valid: false, reason: 'research_required',
    });
    completedTechs.set(['earth_fusion_science']);
    const result = service.validate('fusion_reactor', 63, 92);

    expect(result.valid).toBe(true);
    expect(result.reason).toBeNull();
    expect(result.blockedTiles).toEqual([]);
  });

  it('allows only the refinery matching a crater resource field', () => {
    const oreRefinery: MercuryBuilding = {
      ...baseBuilding,
      id: 'rare_metals_refinery',
      placementRule: 'crater_rim',
      allowedSlotType: 'resource_field',
      resourceFieldType: 'rareMetals',
    };
    const map: MercuryMapData = {
      ...mapWithFusionSite(),
      slots: [
        {
          id: 'ore_field',
          col: 20,
          row: 20,
          slotType: 'resource_field',
          reserved: true,
          adjacentTo: [],
          startingZone: null,
        },
      ],
      miningLocations: [
        {
          slotId: 'ore_field',
          resourceType: 'rareMetals',
          oreRatios: { commonOre: 0.2, rareMetals: 0.8, polarVolatiles: 0 },
          oreRatioDisplay: '80% rare metals',
          adjacentRefinerySlots: ['ore_field'],
        },
      ],
    };
    const service = setup(oreRefinery, map);

    expect(service.validate('rare_metals_refinery', 20, 20, true).valid).toBe(true);
  });

  it('rejects a refinery on the wrong crater resource field', () => {
    const volatileRefinery: MercuryBuilding = {
      ...baseBuilding,
      id: 'volatiles_extractor',
      placementRule: 'polar',
      allowedSlotType: 'resource_field',
      resourceFieldType: 'polarVolatiles',
    };
    const map: MercuryMapData = {
      ...mapWithFusionSite(),
      slots: [
        {
          id: 'ore_field',
          col: 20,
          row: 20,
          slotType: 'resource_field',
          reserved: true,
          adjacentTo: [],
          startingZone: null,
        },
      ],
      miningLocations: [
        {
          slotId: 'ore_field',
          resourceType: 'rareMetals',
          oreRatios: { commonOre: 0.2, rareMetals: 0.8, polarVolatiles: 0 },
          oreRatioDisplay: '80% rare metals',
          adjacentRefinerySlots: ['ore_field'],
        },
      ],
    };
    const service = setup(volatileRefinery, map);

    const result = service.validate('volatiles_extractor', 20, 20, true);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('wrong_slot_type');
    expect(result.blockedTiles).toEqual([[20, 20], [21, 20], [20, 21], [21, 21]]);
  });

  it('marks the whole refinery footprint blocked outside a resource field', () => {
    const oreRefinery: MercuryBuilding = {
      ...baseBuilding,
      id: 'mining_outpost',
      allowedSlotType: 'resource_field',
      resourceFieldType: 'commonOre',
    };
    const service = setup(oreRefinery, mapWithFusionSite());

    const result = service.validate('mining_outpost', 20, 20, true);

    expect(result.blockedTiles).toEqual([[20, 20], [21, 20], [20, 21], [21, 21]]);
  });
});
