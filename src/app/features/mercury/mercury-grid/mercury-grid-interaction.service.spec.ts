import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryBuilding, MercuryMapData, PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryPlacementService } from '@app/core/systems/mercury-placement.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER, NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER }
  from '@app/core/systems/simulation-test-providers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import definitions from '../../../../../public/data/mercury-buildings.json';
import { MercuryGridDataService } from './mercury-grid-data.service';
import { MercuryGridInteractionService } from './mercury-grid-interaction.service';
import { quoteMercuryPayment } from '@app/core/models/mercury-payment';

describe('Mercury stale grid placement selection', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it.each(['factory', 'volatiles_extractor'])(
    'rejects repeated %s placement at the limit before spending or commissioning', (id) => {
      const buildings = definitions as unknown as MercuryBuilding[];
      const definition = buildings.find((building) => building.id === id);
      if (!definition || definition.maxInstances === null) throw new Error('Missing capped definition');
      const placed = signal<PlacedBuilding[]>(Array.from({ length: definition.maxInstances - 1 }, (_, index) => ({
        id: `existing-${index}`, buildingId: id, col: 70 + index * 3, row: 70,
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        status: 'building', buildProgressYears: 0, totalBuildYears: 4,
      })));
      const map: MercuryMapData = { gridCols: 128, gridRows: 128,
        terrainRules: [{ type: 'flat', rowMin: 0, rowMax: 127 }], craterOverrides: [], startingZones: [],
        slots: [20, 30].map((col) => ({ id: `field-${col}`, col, row: 20,
          slotType: 'resource_field', reserved: true, adjacentTo: [], startingZone: null })),
        miningLocations: [20, 30].map((col) => ({ slotId: `field-${col}`, resourceType: 'polarVolatiles',
          oreRatios: { commonOre: 0, rareMetals: 0, polarVolatiles: 1 },
          oreRatioDisplay: '', adjacentRefinerySlots: [] })),
      };
      const place = vi.fn((building: PlacedBuilding) => {
        placed.update((current) => [...current, building]);
        return true;
      });
      const commission = vi.fn();
      TestBed.configureTestingModule({ providers: [
        { provide: DataService, useValue: {
          getMercuryBuilding: (buildingId: string) => buildings.find((building) => building.id === buildingId),
          getMercuryMapData: () => map, getMercuryNoBuildZones: () => [],
          getMercuryMiningLocation: (slotId: string) => map.miningLocations.find((field) => field.slotId === slotId),
        } },
        { provide: GameStateService, useValue: {
          quoteMercuryPayment,
          mercuryBuildings: placed, placeMercuryBuilding: place,
          mercuryAvailableResources: () => ({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 }),
        } },
        { provide: MercuryBuildService, useFactory: (placement: MercuryPlacementService) => ({
          validatePlacement: placement.validate.bind(placement), commissionIncludedMiners: commission,
        }), deps: [MercuryPlacementService] },
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
        NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER,
      ] });
      TestBed.inject(MercuryGridDataService).initialiseCaches();
      const service = TestBed.inject(MercuryGridInteractionService);
      const firstCol = id === 'factory' ? 40 : 19;
      expect(service.handlePlacementOrSelection(firstCol, 19, id, false).placementReason).toBeNull();
      const secondCol = id === 'factory' ? 50 : 29;
      const result = service.handlePlacementOrSelection(secondCol, 19, id, false);
      expect(result.placementReason).toBe('instance_limit');
      expect(result.announcement).toContain('limit');
      expect(result.flashedTiles).toEqual([]);
      expect(place).toHaveBeenCalledTimes(1);
      expect(commission).toHaveBeenCalledTimes(1);
      expect(placed()).toHaveLength(definition.maxInstances);
    },
  );
});