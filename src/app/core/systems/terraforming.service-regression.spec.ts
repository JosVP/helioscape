import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  makeDataMock,
  makeEventBusMock,
  makeGameStateMock,
  makePhase,
  makePlanetState,
  makeTerraformingState,
  setup,
} from './terraforming.service.spec-helpers';

describe('TerraformingService progression regressions', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('rejects a choice belonging to a future phase', () => {
    const gameState = makeGameStateMock({
      terraforming: { mars: makeTerraformingState() },
      planets: { mars: makePlanetState() },
    });
    const service = setup(gameState);

    service.applyChoice('mars', 'mars_phase_2_nitrogen', 'mars_phase_2_nitrogen_choice_a');

    expect(service.canAffordChoice('mars', 'mars_phase_2_nitrogen_choice_a')).toBe(false);
    expect(gameState.addTerraformingChoiceNew).not.toHaveBeenCalled();
    expect(gameState.updateMercuryResources).not.toHaveBeenCalled();
  });

  it('requests only the canonical completion event through the FIFO queue path', () => {
    const phase = makePhase('mars_phase_1_warming', 0);
    const gameState = makeGameStateMock({
      gameYear: 2150,
      terraforming: {
        mars: makeTerraformingState({
          phaseStartYear: 2033,
          effectivePhaseDuration: 90,
          activeChoiceIds: [phase.choices[0].id],
        }),
      },
      planets: { mars: makePlanetState() },
    });
    const eventBus = makeEventBusMock();
    const requests: string[] = [];
    eventBus.cultureEventRequested$.subscribe(({ eventId }) => requests.push(eventId));
    const data = makeDataMock();
    data.getCultureEvent.mockImplementation((id: string) =>
      id === phase.completionCultureEventId ? { id } : undefined);

    const service = setup(gameState, data, eventBus);
    service.processYear(gameState.gameYear());
    TestBed.flushEffects();

    expect(requests).toEqual([phase.completionCultureEventId]);
    expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
  });

  it('publishes a phase-event culture card once when its deadline later expires', () => {
    const phase = makePhase('mars_phase_1_warming', 0);
    Object.assign(phase.events[0], { cultureEventId: 'ce_phase_event' });
    const gameState = makeGameStateMock({
      gameYear: 2170,
      terraforming: {
        mars: makeTerraformingState({
          phaseStartYear: 2033,
          effectivePhaseDuration: 200,
          activeChoiceIds: [phase.choices[0].id],
        }),
      },
      planets: { mars: makePlanetState() },
    });
    const eventBus = makeEventBusMock();
    const requests: string[] = [];
    eventBus.cultureEventRequested$.subscribe(({ eventId }) => requests.push(eventId));
    const data = {
      ...makeDataMock(),
      getTerraformingPlanet: vi.fn(() => ({
        planetId: 'mars' as const,
        openingDecision: null,
        phases: [phase],
        alwaysAvailable: [],
        sliders: [],
      })),
      getCultureEvent: vi.fn((id: string) => id === 'ce_phase_event' ? { id } : undefined),
    };

    const service = setup(gameState, data, eventBus);
    service.processYear(gameState.gameYear());
    TestBed.flushEffects();
    gameState._setYear(2179);
    service.processYear(2179);
    TestBed.flushEffects();

    expect(requests).toEqual(['ce_phase_event']);
  });
});
