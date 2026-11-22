import { vi } from 'vitest';
import type { MercuryComponent } from '@app/core/services/data.service';
import { makeResourceStore } from './mercury-build.service.spec-helpers';

export function makeDataFake(components: MercuryComponent[] = []) {
  const mercuryBuildings = [
    { id: 'refinery', displayName: 'Rare Metals Refinery', description: 'Test refinery', category: 'buildings',
      cost: makeResourceStore({ commonOre: 30, rareMetals: 5 }), energyDrawGw: 4, buildTimeYears: 5,
      repeatable: true, maxInstances: null, unlockCondition: null, placementRule: 'crater_rim',
      allowedSlotType: 'refinery', includedMiners: 1, minerCapacity: 3,
      footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] as [number, number][],
      effects: [{ type: 'resource_rate', resourceId: 'rareMetals', rate: 4 }] },
    { id: 'miner', displayName: 'Miner Unit', description: 'Test miner', category: 'units',
      cost: makeResourceStore({ commonOre: 5 }), energyDrawGw: 1, buildTimeYears: 2,
      repeatable: true, maxInstances: null, unlockCondition: null, placementRule: 'flat',
      allowedSlotType: null, footprint: [], effects: [{ type: 'resource_rate', resourceId: 'commonOre', rate: 0 }] },
    { id: 'solar_array', displayName: 'Solar Array', description: 'Test solar', category: 'buildings',
      cost: makeResourceStore({ commonOre: 15, rareMetals: 5 }), energyDrawGw: -8, buildTimeYears: 2,
      repeatable: true, maxInstances: null, unlockCondition: null, placementRule: 'flat',
      allowedSlotType: null, footprint: [[0, 0], [1, 0], [0, 1], [1, 1]] as [number, number][],
      effects: [{ type: 'dyson_panels_per_year', amount: 1 }] },
  ];
  const mercuryMap = {
    gridCols: 128, gridRows: 128, terrainRules: [], craterOverrides: [],
    slots: [
      { id: 'r_10_10', col: 10, row: 10, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
      { id: 'r_11_10', col: 11, row: 10, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
      { id: 'r_10_11', col: 10, row: 11, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
      { id: 'r_11_11', col: 11, row: 11, slotType: 'refinery', reserved: true, adjacentTo: [], startingZone: null },
    ], miningLocations: [], startingZones: [],
  };
  return {
    getMercuryComponent: vi.fn((id: string) => components.find((component) => component.id === id)),
    getAllMercuryComponents: vi.fn(() => components),
    getMercuryDestination: vi.fn((id: string) => ({ id, displayName: id, transitYears: 1 })),
    getMercuryMapData: vi.fn(() => mercuryMap),
    getMercurySlot: vi.fn((id: string) => mercuryMap.slots.find((slot) => slot.id === id)),
    getMercuryNoBuildZones: vi.fn(() => []),
    getMercuryBuilding: vi.fn((id: string) => mercuryBuildings.find((building) => building.id === id)),
  };
}