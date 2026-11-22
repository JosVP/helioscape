import { TestBed } from '@angular/core/testing';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { PlacedBuilding } from '@app/core/models';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE } from './dyson.config';
import { DysonService } from './dyson.service';
import buildings from '../../../../public/data/mercury-buildings.json';
import {
  type DysonFakeOptions,
  type DysonGameStateFake,
  makeBuilding,
  makeEventBusFake,
  makeGameStateFake,
} from './dyson.service.spec-helpers';

interface ThroughputHarness {
  readonly service: DysonService;
  readonly gameState: DysonGameStateFake;
}

function setup(options: DysonFakeOptions): ThroughputHarness {
  const gameState = makeGameStateFake(options);
  TestBed.configureTestingModule({
    providers: [
      DysonService,
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: makeEventBusFake() },
      { provide: DataService, useValue: {
        getMercuryBuilding: (id: string) => buildings.find((building) => building.id === id),
      } },
    ],
  });
  return { service: TestBed.inject(DysonService), gameState };
}

function additionalFactories(count: number): PlacedBuilding[] {
  return Array.from({ length: count }, (_, index) => makeBuilding({ id: `factory-${index + 2}` }));
}

describe('DysonService mass-driver throughput', () => {
  beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(1));
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('queues output above one mass driver capacity', () => {
    const { service, gameState } = setup({
      buildings: additionalFactories(7),
      multiplier: 1.5,
    });

    expect(service.dysonPanelsPerYear()).toBe(48e12);
    expect(service.dysonLaunchCapacityPerYear()).toBe(32e12);
    expect(service.dysonPanelsLaunchedPerYear()).toBe(32e12);
    expect(service.isLaunchBottlenecked()).toBe(true);

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(
      32e12,
      32e12 / TOTAL_PANELS_FOR_FULL_COVERAGE * 100,
      32e12 * DYSON_ENERGY_PER_PANEL.basic,
      16e12,
    );
  });

  it('accumulates backlog while production remains above launch capacity', () => {
    const { service, gameState } = setup({
      buildings: additionalFactories(7),
      multiplier: 1.5,
    });

    service.processYear(2033);
    service.processYear(2034);

    expect(gameState.dysonPanelsAwaitingLaunch()).toBe(32e12);
    expect(gameState.dysonPanelCount()).toBe(64e12);
  });

  it('uses a second mass driver to clear an existing queue', () => {
    const { service, gameState } = setup({
      panelsAwaitingLaunch: 16e12,
      buildings: [makeBuilding({ id: 'mass-driver-2', buildingId: 'mass_driver' })],
    });

    expect(service.dysonLaunchCapacityPerYear()).toBe(64e12);
    service.processYear(2033);

    expect(gameState.dysonPanelsAwaitingLaunch()).toBe(0);
    expect(gameState.dysonPanelCount()).toBe(20e12);
  });

  it('ships all maximum upgraded production through two mass drivers', () => {
    const { service, gameState } = setup({
      buildings: [
        ...additionalFactories(7),
        makeBuilding({ id: 'mass-driver-2', buildingId: 'mass_driver' }),
      ],
      multiplier: 1.5,
    });

    expect(service.dysonPanelsPerYear()).toBe(48e12);
    expect(service.dysonPanelsLaunchedPerYear()).toBe(48e12);
    expect(service.dysonLaunchUtilization()).toBe(0.75);
    expect(service.isLaunchBottlenecked()).toBe(false);
    service.processYear(2033);
    expect(gameState.dysonPanelCount()).toBe(48e12);
    expect(gameState.dysonPanelsAwaitingLaunch()).toBe(0);
  });

  it('reaches 32 trillion base output at the authored eight-factory limit, not a global clamp', () => {
    const { service } = setup({ buildings: additionalFactories(7) });
    expect(buildings.find((building) => building.id === 'factory')?.maxInstances).toBe(8);
    expect(service.dysonPanelsPerYear()).toBe(32e12);
    expect(service.dysonPanelsLaunchedPerYear()).toBe(32e12);
    expect(service.isLaunchBottlenecked()).toBe(false);
  });
});
