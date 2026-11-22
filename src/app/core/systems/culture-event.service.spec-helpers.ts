import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { CultureEventService } from './culture-event.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { TerraformingService } from './terraforming.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { makeGameLoopStateMock } from '@app/core/services/game-loop.spec-fixtures';
import type { CultureEvent, CultureEventEntry, CultureEventHistoryEntry, EuropaState, PlacedBuilding, PlanetTerraformingState } from '@app/core/models';

export function makeCultureEvent(overrides: Partial<CultureEvent> = {}): CultureEvent {
  return {
    id: 'ce_test',
    title: 'Test Event',
    narratorText: 'Test narrator text.',
    portrait: '/assets/ai/svg/portraits/ce_test.svg',
    choices: [],
    tags: [],
    trigger: { type: 'year_reached', year: 2040 },
    priority: false,
    ...overrides,
  };
}

export function makeCultureEventEntry(overrides: Partial<CultureEventEntry> = {}): CultureEventEntry {
  return {
    eventId: 'ce_test',
    queuedAtYear: 2040,
    priority: false,
    wasInterrupted: false,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

export function makeGameStateFake(opts: {
  gameYear?: number;
  queue?: CultureEventEntry[];
  history?: CultureEventHistoryEntry[];
  europaState?: EuropaState;
  dysonCoveragePercent?: number;
  planetUnlocks?: Record<string, { status: 'locked' | 'in_transit' | 'unlocked' }>;
  terraforming?: Record<string, PlanetTerraformingState>;
  mercuryBuildings?: PlacedBuilding[];
} = {}) {
  const gameYearSignal = signal<number>(opts.gameYear ?? 2033);
  const queueSignal = signal<CultureEventEntry[]>(opts.queue ?? []);
  const historySignal = signal<CultureEventHistoryEntry[]>(opts.history ?? []);
  const europaSignal = signal<EuropaState>(
    opts.europaState ?? {
      missionAuthorised: false,
      impactYear: 0,
      impacted: false,
      lifeConfirmed: false,
      venusSolarDayResult: 0,
    },
  );
  const dysonCoverageSignal = signal<number>(opts.dysonCoveragePercent ?? 0);
  const planetUnlocksSignal = signal<Record<string, { status: 'locked' | 'in_transit' | 'unlocked' }>>(
    opts.planetUnlocks ?? {},
  );
  const terraformingSignal = signal<Record<string, PlanetTerraformingState>>(opts.terraforming ?? {});
  const buildings = signal<PlacedBuilding[]>(opts.mercuryBuildings ?? []);

  return {
    ...makeGameLoopStateMock().state,
    mercuryBuildings: buildings.asReadonly(),
    _setMercuryBuildings: (value: PlacedBuilding[]) => buildings.set(value),
    gameYear: gameYearSignal.asReadonly(),
    cultureEventQueue: queueSignal.asReadonly(),
    cultureEventHistory: historySignal.asReadonly(),
    europaState: europaSignal.asReadonly(),
    dysonCoveragePercent: dysonCoverageSignal.asReadonly(),
    planetUnlocks: planetUnlocksSignal.asReadonly(),
    terraforming: terraformingSignal.asReadonly(),

    // Test write helpers
    _setYear: (y: number) => gameYearSignal.set(y),
    _setQueue: (q: CultureEventEntry[]) => queueSignal.set(q),
    _setHistory: (h: CultureEventHistoryEntry[]) => historySignal.set(h),
    _setEuropa: (e: EuropaState) => europaSignal.set(e),
    _setDysonCoverage: (pct: number) => dysonCoverageSignal.set(pct),
    _setPlanetUnlocks: (u: Record<string, { status: 'locked' | 'in_transit' | 'unlocked' }>) =>
      planetUnlocksSignal.set(u),
    _setTerraforming: (t: Record<string, PlanetTerraformingState>) => terraformingSignal.set(t),

    // Mutation spies
    addToEventQueue: vi.fn((entry: CultureEventEntry) => {
      queueSignal.update((q) => [...q, entry]);
    }),
    addPriorityEvent: vi.fn((eventId: string, queuedAtYear: number) => {
      queueSignal.update((queue) => {
        const priorityEntry: CultureEventEntry = {
          eventId,
          queuedAtYear,
          priority: true,
          wasInterrupted: false,
        };
        if (queue.length === 0) return [priorityEntry];
        const [current, ...rest] = queue;
        return [priorityEntry, { ...current, wasInterrupted: true }, ...rest];
      });
    }),
    shiftEventQueue: vi.fn(() => {
      queueSignal.update((q) => q.slice(1));
    }),
    removeEventFromQueue: vi.fn((eventId: string) => {
      queueSignal.update((q) => q.filter((entry) => entry.eventId !== eventId));
    }),
    recordEventHistory: vi.fn((entry: CultureEventHistoryEntry) => {
      historySignal.update((h) => [...h, entry]);
    }),
    incrementNaturalist: vi.fn(),
    incrementArchitect: vi.fn(),
  };
}

export function makeDataFake(events: CultureEvent[] = []) {
  return {
    getCultureEvent: vi.fn((id: string) => events.find((e) => e.id === id)),
    getAllCultureEvents: vi.fn(() => events),
  };
}

export function makeEventBusFake() {
  return {
    techUnlocked$: new Subject<{ planetId: string; nodeId: string }>(),
    milestoneReached$: new Subject<string>(),
    terraformingChoiceApplied$: new Subject<{ planetId: string; choiceId: string }>(),
    terraformingPhaseChanged$: new Subject<{ planetId: string; phase: number }>(),
    terraformingPhaseCompleted$: new Subject<{ planetId: string; phase: number }>(),
    bioPhaseCompleted$: new Subject<{ planetId: string; phaseId: string }>(),
    bioPhaseCollapsed$: new Subject<{ planetId: string; phaseId: string }>(),
    cultureEventTriggered$: new Subject<string>(),
    cultureEventRequested$: new Subject<{ eventId: string; priority?: boolean }>(),
  };
}

export function makeTerraformingServiceFake() {
  return {
    commitVenusOpeningDecision: vi.fn(),
    unlockVenusCoolingAfterEuropaImpactReveal: vi.fn(),
  };
}

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------

export type GameStateFake = ReturnType<typeof makeGameStateFake>;
export type DataFake = ReturnType<typeof makeDataFake>;
export type EventBusFake = ReturnType<typeof makeEventBusFake>;
export type TerraformingServiceFake = ReturnType<typeof makeTerraformingServiceFake>;
export type CultureGameLoopFake = Pick<GameLoopService, 'pauseFor' | 'resumeFor'>;

export function setup(
  opts: Parameters<typeof makeGameStateFake>[0] = {},
  events: CultureEvent[] = [],
): {
  service: CultureEventService;
  gameState: GameStateFake;
  data: DataFake;
  eventBus: EventBusFake;
  terraformingService: TerraformingServiceFake;
  gameLoop: CultureGameLoopFake;
} {
  const gameState = makeGameStateFake(opts);
  const data = makeDataFake(events);
  const eventBus = makeEventBusFake();
  const terraformingService = makeTerraformingServiceFake();
  const gameLoop = {
    pauseFor: vi.fn(() => gameState.setPaused(true)),
    resumeFor: vi.fn(() => gameState.setPaused(false)),
  } satisfies CultureGameLoopFake;

  TestBed.configureTestingModule({
    providers: [
      CultureEventService,
      { provide: DataService, useValue: data },
      { provide: GameStateService, useValue: gameState },
      { provide: GameLoopService, useValue: gameLoop },
      { provide: EventBusService, useValue: eventBus },
      { provide: TerraformingService, useValue: terraformingService },
      { provide: DebugService, useValue: { mercuryBaseAvailable: () => false } },
    ],
  });

  const service = TestBed.inject(CultureEventService);
  return { service, gameState, data, eventBus, terraformingService, gameLoop };
}

