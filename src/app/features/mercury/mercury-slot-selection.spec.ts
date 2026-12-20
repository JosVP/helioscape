import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryBuilding, MercuryMapData, PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryStartingBuildService } from '@app/core/systems/mercury-starting-build.service';
import { beforeEach, describe, expect, it } from 'vitest';
import definitions from '../../../../public/data/mercury-buildings.json';
import { MercuryComponent } from './mercury.component';

describe('Mercury offset refinery selection', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('uses the covered resource site when any of the four building tiles is clicked', () => {
    const placed: PlacedBuilding = { id: 'rig', buildingId: 'mining_outpost', col: 19, row: 19,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'operational', buildProgressYears: 3, totalBuildYears: 3 };
    const buildings = definitions as unknown as MercuryBuilding[];
    const map: MercuryMapData = { gridCols: 128, gridRows: 128,
      terrainRules: [], craterOverrides: [], miningLocations: [], startingZones: [],
      slots: [{ id: 'ore-site', col: 20, row: 20, slotType: 'resource_field',
        reserved: true, adjacentTo: [], startingZone: null }],
    };
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getMercuryBuilding: (id: string) => buildings.find((building) => building.id === id),
        getMercuryMapData: () => map,
      } },
      { provide: GameStateService, useValue: {
        mercuryBuildings: signal([placed]), mercurySelectedZone: signal(null),
        mercuryStartingBuildStep: signal(0), mercuryStartingBuildComplete: signal(true),
      } },
      { provide: DebugService, useValue: { disableMercurySetup: signal(true) } },
      { provide: MercuryStartingBuildService, useValue: {
        currentStepDef: () => null, isActive: () => false,
      } },
    ] });
    const component = TestBed.runInInjectionContext(() => new MercuryComponent());
    for (const [col, row] of [[19, 19], [20, 19], [19, 20], [20, 20]]) {
      component.onTileClicked({ col, row, hasBuilding: true, terrain: 'flat',
        slotId: col === 20 && row === 20 ? 'ore-site' : null });
      expect(component.activeBuildingInfo()).toEqual({
        buildingId: 'mining_outpost', placedId: 'rig', slotId: 'ore-site',
      });
    }
  });
});