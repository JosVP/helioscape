import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MercuryBuildService } from './mercury-build.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER, NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER }
  from './simulation-test-providers';
import type { MercuryComponent } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { PlanetBioState, ResourceStore } from '@app/core/models';
import {
  makeComponent,
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makePlanetBioState,
  makeQueueEntry,
  makeResourceStore,
} from './mercury-build.service.spec-helpers';

describe('MercuryBuildService placement validation', () => {
  let service: MercuryBuildService;
  let gameState: ReturnType<typeof makeGameStateFake>;
  let data: ReturnType<typeof makeDataFake>;
  let eventBus: ReturnType<typeof makeEventBusFake>;

  function setup(
    components: MercuryComponent[] = [],
    gameStateOpts: Parameters<typeof makeGameStateFake>[0] = {},
  ): void {
    gameState = makeGameStateFake(gameStateOpts);
    data = makeDataFake(components);
    eventBus = makeEventBusFake();

    TestBed.configureTestingModule({
      providers: [
        MercuryBuildService,
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
        NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER,
        { provide: DataService, useValue: data },
        { provide: GameStateService, useValue: gameState },
        { provide: EventBusService, useValue: eventBus },
      ],
    });

    service = TestBed.inject(MercuryBuildService);
  }

  beforeEach(() => TestBed.resetTestingModule());

  describe('validatePlacement', () => {
    it('returns valid for compatible slot type and enough resources', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 }),
        buildings: [
          {
            id: 'solar-1',
            buildingId: 'solar_array',
            col: 30,
            row: 30,
            paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
            status: 'operational',
            buildProgressYears: 2,
            totalBuildYears: 2,
          },
        ],
      });

      const result = service.validatePlacement('refinery', 10, 10);
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
      expect(result.footprintTiles).toEqual([[10, 10], [11, 10], [10, 11], [11, 11]]);
    });

    it('does not constrain placement by local power supply', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 }),
        buildings: [],
      });

      const result = service.validatePlacement('refinery', 10, 10);

      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });

    it('returns wrong_slot_type when required slot type does not match', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 }),
        buildings: [],
      });

      const result = service.validatePlacement('refinery', 20, 20);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('wrong_slot_type');
    });

    it('returns occupied when footprint overlaps an existing building', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 }),
        buildings: [
          {
            id: 'placed-1',
            buildingId: 'solar_array',
            col: 10,
            row: 10,
            paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
            status: 'operational',
            buildProgressYears: 2,
            totalBuildYears: 2,
          },
        ],
      });

      const result = service.validatePlacement('refinery', 10, 10);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('occupied');
    });

    it('returns out_of_bounds when any footprint tile is outside map bounds', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 100, rareMetals: 100, polarVolatiles: 100 }),
        buildings: [],
      });

      const result = service.validatePlacement('solar_array', 127, 127);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('out_of_bounds');
    });

    it('returns insufficient_materials when resources are too low', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
        buildings: [],
      });

      const result = service.validatePlacement('solar_array', 30, 30);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('insufficient_materials');
    });

    it('ignoreCost bypasses insufficient materials checks', () => {
      setup([], {
        resources: makeResourceStore({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
        buildings: [],
      });

      const result = service.validatePlacement('solar_array', 30, 30, true);
      expect(result.valid).toBe(true);
      expect(result.reason).toBeNull();
    });
  });
});
