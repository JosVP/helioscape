import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlanetTerraformingState, TerraformingPhase } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { SettingsService } from '@app/core/services/settings.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingPhaseEventService } from './terraforming-phase-event.service';

describe('TerraformingPhaseEventService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('fires a guaranteed event after a weighted event already occurred', () => {
    const weighted = event('weighted', 0.5);
    const guaranteed = { ...event('guaranteed', 0.8), triggerMode: 'guaranteed' as const };
    const state = terraformingState(['weighted']);
    const setPendingPhaseEvent = vi.fn();
    const { service } = setup([weighted, guaranteed], state, setPendingPhaseEvent);
    vi.spyOn(Math, 'random').mockReturnValue(0.999);

    service.rollPhaseEvent('venus', 2100, 0.8);

    expect(setPendingPhaseEvent).toHaveBeenCalledWith('venus', expect.objectContaining({
      eventId: 'guaranteed', firedYear: 2100,
    }));
  });

  it('retains the one-weighted-event-per-phase rule', () => {
    const state = terraformingState(['weighted-a']);
    const setPendingPhaseEvent = vi.fn();
    const { service } = setup([event('weighted-a', 0.5), event('weighted-b', 0.6)],
      state, setPendingPhaseEvent);

    service.rollPhaseEvent('venus', 2100, 0.8);

    expect(setPendingPhaseEvent).not.toHaveBeenCalled();
  });

  it('pauses synchronously when a new phase choice is configured to pause catch-up', () => {
    const setPendingPhaseEvent = vi.fn();
    const { service, pauseFor } = setup([
      { ...event('guaranteed', 0.5), triggerMode: 'guaranteed' },
    ], terraformingState([]),
      setPendingPhaseEvent, true);

    service.rollPhaseEvent('venus', 2100, 0.8);

    expect(pauseFor).toHaveBeenCalledExactlyOnceWith('phase-choice');
  });
});

function setup(events: TerraformingPhase['events'], state: PlanetTerraformingState,
  setPendingPhaseEvent: ReturnType<typeof vi.fn>, pauseOnChoice = false): {
    service: TerraformingPhaseEventService;
    pauseFor: ReturnType<typeof vi.fn>;
  } {
  const phase = { events, eventTriggerProbability: 1 } as unknown as TerraformingPhase;
  const pauseFor = vi.fn();
  TestBed.configureTestingModule({ providers: [TerraformingPhaseEventService,
    { provide: GameLoopService, useValue: { pauseFor } },
    { provide: SettingsService, useValue: { pauseOnSubPhaseChoice: () => pauseOnChoice } },
    { provide: GameStateService, useValue: {
      terraforming: () => ({ venus: state }), setPendingPhaseEvent,
      addFiredPhaseEventId: vi.fn(),
    } },
    { provide: DataService, useValue: { getCultureEvent: vi.fn() } },
    { provide: EventBusService, useValue: { cultureEventRequested$: new Subject() } },
    { provide: TerraformingLookupService, useValue: {
      getPhaseData: () => phase, getPendingEventDefinition: vi.fn(),
    } },
    { provide: TerraformingCostService, useValue: { deductCost: vi.fn() } },
  ] });
  return { service: TestBed.inject(TerraformingPhaseEventService), pauseFor };
}

function event(id: string, triggerWindowFraction: number): TerraformingPhase['events'][number] {
  return { id, name: id, description: id, sign: 'negative', applicableChoiceIds: ['all'],
    triggerWeight: 1, triggerWindowFraction, deadlineYears: 10, responseOptions: [],
    ignoredEffect: { extensionPercent: 0, description: 'None.' } };
}

function terraformingState(firedPhaseEventIds: string[]): PlanetTerraformingState {
  return { planetId: 'venus', currentPhaseId: 'venus_phase_2_co2_removal', phaseStartYear: 2033,
    effectivePhaseDuration: 100, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds, crossPlanetFlagsSet: [], completedPhaseIds: [],
    completedPhaseYears: {},
    stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [], actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null };
}
