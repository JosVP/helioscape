import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryBuilding, MercuryMinerState, PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';
import { MercurySidebarComponent } from './sidebar.component';

function makeBuilding(id: string): MercuryBuilding {
  return {
    id,
    displayName: id,
    description: '',
    category: 'buildings',
    cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    energyDrawGw: 0,
    buildTimeYears: 1,
    repeatable: true,
    maxInstances: null,
    unlockCondition: null,
    placementRule: 'flat',
    effects: [],
  };
}

describe('MercurySidebarComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('keeps building options in authored JSON order', () => {
    const definitions = [
      makeBuilding('solar_array'),
      makeBuilding('mining_outpost'),
      makeBuilding('rare_metals_refinery'),
      makeBuilding('volatiles_extractor'),
      makeBuilding('factory'),
      makeBuilding('launch_pad'),
      makeBuilding('fusion_reactor'),
      makeBuilding('mass_driver'),
    ];
    const placedBuildings = signal<PlacedBuilding[]>([]);
    const miners = signal<MercuryMinerState>({ poolCount: 0, assignments: {} });

    TestBed.configureTestingModule({
      providers: [
        { provide: DataService, useValue: { getAllMercuryBuildings: () => definitions } },
        {
          provide: GameStateService,
          useValue: {
            completedTechs: signal<string[]>([]).asReadonly(),
            mercuryBuildings: placedBuildings.asReadonly(),
            mercuryMiners: miners.asReadonly(),
          },
        },
        { provide: MercuryBuildService, useValue: {} },
        { provide: MercurySidebarLogicService, useValue: {} },
      ],
    });

    const component = TestBed.runInInjectionContext(() => new MercurySidebarComponent());

    expect(component.filteredBuildings().map((building) => building.id)).toEqual([
      'solar_array',
      'mining_outpost',
      'rare_metals_refinery',
      'volatiles_extractor',
      'factory',
      'launch_pad',
      'fusion_reactor',
      'mass_driver',
    ]);
  });
});
