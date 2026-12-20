import { TestBed } from '@angular/core/testing';
import type { MercuryBuilding, MercuryMapData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { computeMercuryResourceRates, unlockSlotsAdjacentToBuilding }
  from '@app/core/services/game-state/mercury-state.selectors';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import definitions from '../../../../public/data/mercury-buildings.json';
import { makeGameStateFake } from './mercury-build.service.spec-helpers';
import { MercuryRefineryService } from './mercury-refinery.service';

describe('Mercury offset refinery site integration', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup(dc: number, dr: number) {
    const gameState = makeGameStateFake({ buildings: [{
      id: 'rig', buildingId: 'mining_outpost', col: 20 - dc, row: 20 - dr,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'operational', buildProgressYears: 3, totalBuildYears: 3,
    }] });
    const buildings = definitions as unknown as MercuryBuilding[];
    const map: MercuryMapData = {
      gridCols: 128, gridRows: 128, terrainRules: [], craterOverrides: [], startingZones: [],
      slots: [{ id: 'ore', col: 20, row: 20, slotType: 'resource_field', reserved: true,
        adjacentTo: ['adjacent'], startingZone: null }],
      miningLocations: [{ slotId: 'ore', resourceType: 'commonOre',
        oreRatios: { commonOre: 0.7, rareMetals: 0.3, polarVolatiles: 0 },
        oreRatioDisplay: '', adjacentRefinerySlots: [] }],
    };
    const unassignMiner = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: { ...gameState, unassignMiner } },
      { provide: DataService, useValue: {
        getMercuryBuilding: (id: string) => buildings.find((definition) => definition.id === id),
        getMercuryMapData: () => map,
        getMercuryMiningLocation: (id: string) => map.miningLocations.find((field) => field.slotId === id),
      } },
    ] });
    return { service: TestBed.inject(MercuryRefineryService), gameState,
      data: TestBed.inject(DataService), unassignMiner };
  }

  it.each([[0, 0], [1, 0], [0, 1], [1, 1]])(
    'commissions, assigns and produces from site under corner %i,%i', (dc, dr) => {
      const { service, gameState, data, unassignMiner } = setup(dc, dr);
      const building = gameState.mercuryBuildings()[0];
      service.commissionIncludedMiners(building);
      service.commissionIncludedMiners(building);
      expect(gameState.mercuryMiners().assignments).toEqual({ ore: 1 });
      gameState.addMinerToPool(3);
      expect(service.assignMiner('ore')).toBe(true);
      expect(service.assignMiner('ore')).toBe(true);
      expect(service.assignMiner('ore')).toBe(false);
      expect(service.assignMiner('not-a-site')).toBe(false);
      const rates = computeMercuryResourceRates([building], gameState.mercuryMiners(), {}, {}, data);
      expect(rates.commonOre).toBe(10.5);
      expect(rates.rareMetals).toBe(4.5);
      expect(unlockSlotsAdjacentToBuilding({ adjacent: 'locked' }, building, data))
        .toEqual({ adjacent: 'available' });
      expect(service.unassignMiner('ore')).toBe(true);
      expect(unassignMiner).toHaveBeenCalledWith('ore');
    },
  );

  it('rejects manual assignment until construction finishes', () => {
    const { service, gameState } = setup(1, 1);
    gameState._setBuildings(gameState.mercuryBuildings().map((building) => ({ ...building, status: 'building' })));
    gameState.addMinerToPool(1);
    expect(service.assignMiner('ore')).toBe(false);
  });
});