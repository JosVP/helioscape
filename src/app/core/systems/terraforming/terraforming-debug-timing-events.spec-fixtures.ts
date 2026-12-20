import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { TerraformingData, TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { makeEventBusMock, makeGameStateMock, makePlanetState,
  makeTerraformingState } from '../terraforming.service.spec-helpers';
import { TerraformingDebugTimingService } from './terraforming-debug-timing.service';
import { TerraformingPhaseEventService } from './terraforming-phase-event.service';

/** Real event dispatch, resolution, environment and progression over authored Venus data. */
export function setupDebugTimingEvents() {
  const data = structuredClone(terraformingJson) as unknown as TerraformingData;
  const phase = data.planets.venus.phases.find((item) =>
    item.events.some((event) => event.id === 'venus_evt_cloud_settlement_buoyancy'));
  if (!phase) throw new Error('Missing authored Venus buoyancy phase');
  const mandatory = phase.events.find((event) => event.triggerMode === 'guaranteed');
  if (!mandatory) throw new Error('Missing guaranteed Venus event');
  const state = makeGameStateMock({
    unlockedPlanets: ['venus'],
    terraforming: { venus: makeTerraformingState({
      planetId: 'venus', currentPhaseId: phase.id, venusOpeningDecision: 'wild',
      activeChoiceIds: [phase.choices[0].id],
      completedPhaseIds: ['venus_opening_decision', 'venus_phase_1_cooling'],
      completedPhaseYears: { venus_opening_decision: 2033, venus_phase_1_cooling: 2033 },
    }) },
    planets: { venus: makePlanetState({ id: 'venus' }) },
  });
  const paused = signal(false);
  const bus = makeEventBusMock();
  const dispatch = vi.spyOn(bus.cultureEventRequested$, 'next');
  TestBed.configureTestingModule({ providers: [
    { provide: GameStateService, useValue: {
      ...state, isPaused: paused, gameSpeed: signal(1),
      setPaused: (value: boolean): void => paused.set(value),
      advanceYear: (): void => state._setYear(state.gameYear() + 1),
    } },
    { provide: DataService, useValue: {
      getTerraformingPlanet: (id: TerraformingPlanetId) => data.planets[id],
      getCultureEvent: (id: string) => ({ id }),
    } },
    { provide: DebugService, useValue: { oneSecondTerraforming: signal(true) } },
    { provide: EventBusService, useValue: bus },
  ] });
  const timing = TestBed.inject(TerraformingDebugTimingService);
  const events = TestBed.inject(TerraformingPhaseEventService);
  const roll = vi.spyOn(events, 'rollPhaseEvent');
  const loop = TestBed.inject(GameLoopService);
  TestBed.flushEffects();
  loop.start();
  TestBed.flushEffects();
  const resolve = (): void => {
    const pending = state.terraforming()['venus'].pendingPhaseEvent;
    const event = phase.events.find((item) => item.id === pending?.eventId);
    const response = event?.responseOptions.find((item) => !item.cost) ?? event?.responseOptions[0];
    if (!response) throw new Error('Missing pending event response');
    events.resolvePhaseEvent('venus', response.id);
    if (state.terraforming()['venus'].pendingPhaseEvent?.resolvedResponseId === response.id) {
      state.setPendingPhaseEvent('venus', null);
    }
    loop.resumeFor('phase-choice');
    TestBed.flushEffects();
  };
  return { state, phase, mandatory, timing, events, roll, dispatch, loop, resolve };
}