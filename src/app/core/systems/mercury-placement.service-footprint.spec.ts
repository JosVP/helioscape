import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryBuilding, MercuryMapData, PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import definitions from '../../../../public/data/mercury-buildings.json';
import { MercuryPlacementService } from './mercury-placement.service';
import { quoteMercuryPayment } from '@app/core/models/mercury-payment';

const buildings = definitions as unknown as MercuryBuilding[];

describe('Mercury refinery footprints and authoritative caps', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup(buildingId: string, placed: PlacedBuilding[] = []) {
    const definition = buildings.find((building) => building.id === buildingId);
    if (!definition) throw new Error('Missing test definition');
    const map: MercuryMapData = {
      gridCols: 128, gridRows: 128, terrainRules: [{ type: 'flat', rowMin: 0, rowMax: 127 }],
      craterOverrides: [], startingZones: [],
      noBuildZones: [{ colMin: 19, colMax: 21, rowMin: 19, rowMax: 21 }],
      slots: [{ id: 'field', col: 20, row: 20, slotType: 'resource_field',
        reserved: true, adjacentTo: [], startingZone: null }],
      miningLocations: [{ slotId: 'field', resourceType: definition.resourceFieldType ?? 'commonOre',
        oreRatios: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        oreRatioDisplay: '', adjacentRefinerySlots: [] }],
    };
    const state = signal(placed);
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getMercuryBuilding: (id: string) => buildings.find((building) => building.id === id),
        getMercuryMapData: () => map,
        getMercuryNoBuildZones: () => map.noBuildZones,
        getMercuryMiningLocation: (id: string) => map.miningLocations.find((site) => site.slotId === id),
      } },
      { provide: GameStateService, useValue: {
        quoteMercuryPayment,
        mercuryBuildings: state,
        mercuryAvailableResources: () => ({ commonOre: 1e6, rareMetals: 1e6, polarVolatiles: 1e6 }),
      } },
    ] });
    return { service: TestBed.inject(MercuryPlacementService), definition, map, state };
  }

  it.each(['mining_outpost', 'rare_metals_refinery', 'volatiles_extractor'])(
    'allows every footprint corner of %s to cover its resource site', (id) => {
      const { service } = setup(id);
      for (const [dc, dr] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const result = service.validate(id, 20 - dc, 20 - dr);
        expect(result.valid).toBe(true);
        expect(result.footprintTiles).toContainEqual([20, 20]);
      }
    },
  );

  it('rejects a wrong resource field under a non-origin corner', () => {
    const { service, map } = setup('mining_outpost');
    map.miningLocations[0].resourceType = 'rareMetals';
    expect(service.validate('mining_outpost', 19, 19).reason).toBe('wrong_slot_type');
  });

  it('does not exempt unrelated buildings from reserved fields or crater no-build zones', () => {
    const { service } = setup('factory');
    expect(service.validate('factory', 19, 19).reason).toBe('reserved_slot');
    expect(service.validate('factory', 18, 19).reason).toBe('no_build');
  });

  it('rejects overlapping refinery footprints even with a shifted site', () => {
    const { service, state } = setup('mining_outpost');
    state.set([{ id: 'existing', buildingId: 'mining_outpost', col: 20, row: 20,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'building', buildProgressYears: 0, totalBuildYears: 3 }]);
    expect(service.validate('mining_outpost', 19, 19).reason).toBe('occupied');
  });

  it.each(['factory', 'volatiles_extractor', 'mass_driver'])(
    'counts construction toward the authored %s cap, even with cost bypass', (id) => {
      const { service, definition, state } = setup(id);
      const count = definition.maxInstances ?? 0;
      state.set(Array.from({ length: count }, (_, index) => ({
        id: `${id}-${index}`, buildingId: id, col: 70 + index * 3, row: 70,
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        status: index === 0 ? 'operational' : 'building',
        buildProgressYears: 0, totalBuildYears: definition.buildTimeYears,
      })));
      expect(service.validate(id, 19, 19).reason).toBe('instance_limit');
      expect(service.validate(id, 19, 19, true).reason).toBe('instance_limit');
    },
  );
});