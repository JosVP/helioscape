import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { PlanetState, PlanetUnlockState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { PlanetUnlockService } from './planet-unlock.service';
import { NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER } from './simulation-test-providers';

describe('PlanetUnlockService debug terraforming gate', () => {
  const bypassGate = signal(false);
  const mercuryBypass = signal(false);
  const unlocks = signal<Record<string, PlanetUnlockState>>({});
  const planetData = [
    {
      id: 'mercury',
      unlock: {
        type: 'mission' as const,
        missionId: 'earth_launch_mercury_mission',
        transitYears: 3,
        arrivalEventId: 'ce_mercury_arrival',
      },
    },
    {
      id: 'mars',
      unlock: { type: 'mercury_zone_selected' as const, eventId: 'ce_inner_worlds_unlocked' },
    },
    {
      id: 'venus',
      unlock: {
        type: 'mercury_zone_selected' as const,
        eventId: 'ce_inner_worlds_unlocked',
        setFlag: 'venus_opening_decision_available',
      },
    },
  ];

  function setup(): { eventQueue: ReturnType<typeof signal<string[]>> } {
    const gameYear = signal(2033);
    const completedTechs = signal<string[]>([]);
    const planets = signal<Record<string, PlanetState>>({});
    const selectedZone = signal<string | null>(null);
    const eventQueue = signal<string[]>([]);
    const earthFlags = signal<Record<string, boolean>>({});

    TestBed.configureTestingModule({
      providers: [
        PlanetUnlockService,
        NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER,
        {
          provide: DebugService,
          useValue: {
            enableTerraforming: bypassGate.asReadonly(),
            mercuryUnlocked: mercuryBypass.asReadonly(),
          },
        },
        {
          provide: DataService,
          useValue: {
            getAllPlanets: () => planetData,
            getPlanet: (id: string) => planetData.find((planet) => planet.id === id),
            getCultureEvent: () => ({ id: 'ce_inner_worlds_unlocked' }),
          },
        },
        {
          provide: EventBusService,
          useValue: {
            planetTransitStarted$: new Subject<unknown>(),
            planetUnlocked$: new Subject<unknown>(),
          },
        },
        {
          provide: GameStateService,
          useValue: {
            gameYear: gameYear.asReadonly(),
            completedTechs: completedTechs.asReadonly(),
            planets: planets.asReadonly(),
            planetUnlocks: unlocks.asReadonly(),
            mercurySelectedZone: selectedZone.asReadonly(),
            unlockPlanet: (planetId: string, year: number) => {
              unlocks.update((states) => ({
                ...states,
                [planetId]: { ...states[planetId], status: 'unlocked', unlockedYear: year },
              }));
            },
            getPlanetUnlockState: (planetId: string) => unlocks()[planetId] ?? null,
            addToEventQueue: (entry: { eventId: string }) => {
              eventQueue.update((queue) => [...queue, entry.eventId]);
            },
            markPlanetUnlockFlagFired: (planetId: string, flag: string) => {
              unlocks.update((states) => ({
                ...states,
                [planetId]: {
                  ...states[planetId],
                  firedFlags: [...(states[planetId]?.firedFlags ?? []), flag],
                },
              }));
            },
            setEarthFlag: (flag: string, value: boolean) => {
              earthFlags.update((flags) => ({ ...flags, [flag]: value }));
            },
          },
        },
      ],
    });
    TestBed.inject(PlanetUnlockService);
    TestBed.flushEffects();
    return { eventQueue };
  }

  beforeEach(() => {
    TestBed.resetTestingModule();
    bypassGate.set(false);
    mercuryBypass.set(false);
    unlocks.set({
      mercury: { planetId: 'mercury', status: 'mission_available',
        missionId: 'earth_launch_mercury_mission', firedFlags: [] },
      mars: { planetId: 'mars', status: 'locked', firedFlags: [] },
      venus: { planetId: 'venus', status: 'locked', firedFlags: [] },
    });
  });

  it('keeps Mars and Venus locked when debug bypass is off', () => {
    setup();

    expect(unlocks()['mars'].status).toBe('locked');
    expect(unlocks()['venus'].status).toBe('locked');
  });

  it('unlocks Mars and Venus without a Mercury zone when debug bypass is on', () => {
    bypassGate.set(true);
    const { eventQueue } = setup();

    expect(unlocks()['mars'].status).toBe('unlocked');
    expect(unlocks()['venus'].status).toBe('unlocked');
    expect(eventQueue()).toEqual([]);
  });

  it('does not bypass launch, but can skip travel after commitment', () => {
    mercuryBypass.set(true);
    setup();

    expect(unlocks()['mercury'].status).toBe('mission_available');
    unlocks.update(states => ({ ...states, mercury: { ...states['mercury'], status: 'in_transit',
      committedYear: 2033, transitStartYear: 2033, arrivalYear: 2036 } }));
    TestBed.flushEffects();
    expect(unlocks()['mercury']).toMatchObject({ status: 'unlocked', committedYear: 2033 });
  });
});
