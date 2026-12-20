import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { GameSpeed, PlanetTerraformingState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { LogisticsService } from '../logistics.service';
import { MercuryBuildService } from '../mercury-build.service';
import { TerraformingService } from '../terraforming.service';
import {
  makeDataMock, makeEventBusMock, makeGameStateMock, makePlanetState, makeTerraformingState,
} from '../terraforming.service.spec-helpers';
import { TerraformingPhaseEventService } from './terraforming-phase-event.service';
import { TerraformingTransitService } from './terraforming-transit.service';
import { TerraformingVenusService } from './terraforming-venus.service';
import { TerraformingVisualService } from './terraforming-visual.service';

export function setupDebugTiming(speed: GameSpeed = 1, duration = 90, active = false) {
  const enabled = signal(true);
  const paused = signal(false);
  const gameSpeed = signal(speed);
  const data = makeDataMock();
  const phases = data.getTerraformingPlanet('mars').phases;
  phases[0].events = [];
  const state = makeGameStateMock({
    terraforming: { mars: makeTerraformingState({
      effectivePhaseDuration: duration,
      activeChoiceIds: active ? [phases[0].choices[0].id] : [],
    }) },
    planets: { mars: makePlanetState() },
  });
  const events = {
    applyPendingDeadlineIfNeeded: vi.fn(), rollPhaseEvent: vi.fn(),
  };
  const gameState = {
    ...state, gameSpeed, isPaused: paused,
    setSpeed: (value: GameSpeed): void => gameSpeed.set(value),
    setPaused: (value: boolean): void => paused.set(value),
    advanceYear: (): void => state._setYear(state.gameYear() + 1),
  };
  TestBed.configureTestingModule({ providers: [
    { provide: GameStateService, useValue: gameState },
    { provide: DataService, useValue: data },
    { provide: EventBusService, useValue: makeEventBusMock() },
    { provide: DebugService, useValue: {
      oneSecondTerraforming: enabled,
      bypassTerraformingRequirements: signal(false),
      disableTerraformingStartingGate: signal(false), crashEuropa: signal(false),
    } },
    { provide: MercuryBuildService, useValue: {
      queueComponent: vi.fn(() => true), countQueuedAndBuilt: vi.fn(() => 0),
    } },
    { provide: LogisticsService, useValue: { isOperational: vi.fn(() => false) } },
    { provide: TerraformingPhaseEventService, useValue: events },
    { provide: TerraformingTransitService, useValue: { processInTransitOrders: vi.fn() } },
    { provide: TerraformingVenusService, useValue: {
      processDebugYear: vi.fn(), checkCrossPlanetFlows: vi.fn(),
    } },
    { provide: TerraformingVisualService, useValue: { compute: vi.fn(() => null) } },
  ] });
  const facade = TestBed.inject(TerraformingService);
  const loop = TestBed.inject(GameLoopService);
  TestBed.flushEffects();
  loop.start();
  TestBed.flushEffects();
  const choose = (index = 0): void => {
    facade.applyChoice('mars', phases[0].choices[index].id);
    TestBed.flushEffects();
  };
  const replace = (next: PlanetTerraformingState): void => {
    state._setTerraforming({ mars: next });
    TestBed.flushEffects();
  };
  return { state, enabled, facade, loop, phases, events, choose, replace };
}