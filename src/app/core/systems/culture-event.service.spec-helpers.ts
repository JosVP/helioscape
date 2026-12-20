import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { CultureEventService } from './culture-event.service';
import { CultureEventTriggerService } from './culture-event-trigger.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { TerraformingService } from './terraforming.service';
import { TechTreeService } from './tech-tree.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import type { CultureEvent, CultureEventAction, CultureEventEntry, CultureEventRequest } from '@app/core/models';
import { makeGameStateFake } from './culture-event-state.spec-fixtures';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
export { makeGameStateFake } from './culture-event-state.spec-fixtures';

export function currentAction(service: CultureEventService): CultureEventAction {
  const action = service.currentAction();
  if (!action) throw new Error('Expected displayed culture occurrence');
  return action;
}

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
    occurrenceId: overrides.eventId ?? 'ce_test',
    context: { kind: 'global' },
    queuedAtYear: 2040,
    priority: false,
    wasInterrupted: false,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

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
    cultureEventRequested$: new Subject<CultureEventRequest>(),
  };
}

export function makeTerraformingServiceFake() {
  return {
    commitVenusOpeningDecision: vi.fn(),
    getEuropaImpactCost: vi.fn(() => ({ commonOre: 1, rareMetals: 1, polarVolatiles: 1 })),
    getEuropaImpactCommitmentBlockers: vi.fn((): string[] => []),
    unlockVenusCoolingAfterEuropaImpactReveal: vi.fn(),
  };
}

export function processCultureYear(year: number): void {
  TestBed.inject(CultureEventTriggerService).processYear(year);
}

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------

export type GameStateFake = ReturnType<typeof makeGameStateFake>;
export type DataFake = ReturnType<typeof makeDataFake>;
export type EventBusFake = ReturnType<typeof makeEventBusFake>;
export type TerraformingServiceFake = ReturnType<typeof makeTerraformingServiceFake>;
export type CultureGameLoopFake = Pick<GameLoopService,
  'pauseFor' | 'resumeFor' | 'scheduleRealTimeTask' | 'isPauseReasonActive'>;

export function setup(
  opts: Parameters<typeof makeGameStateFake>[0] = {},
  events: CultureEvent[] = [],
  options: { commandBoundarySynchronizes?: boolean; phaseChoicePaused?: boolean } = {},
): {
  service: CultureEventService;
  gameState: GameStateFake;
  data: DataFake;
  eventBus: EventBusFake;
  terraformingService: TerraformingServiceFake;
  techTreeService: Pick<TechTreeService, 'applyEffects'>;
  gameLoop: CultureGameLoopFake;
} {
  const gameState = makeGameStateFake(opts);
  const data = makeDataFake(events);
  const eventBus = makeEventBusFake();
  const terraformingService = makeTerraformingServiceFake();
  const techTreeService: Pick<TechTreeService, 'applyEffects'> = { applyEffects: vi.fn() };
  const gameLoop = {
    pauseFor: vi.fn(() => gameState.setPaused(true)),
    resumeFor: vi.fn(() => gameState.setPaused(false)),
    isPauseReasonActive: vi.fn((reason: string) =>
      options.phaseChoicePaused === true && reason === 'phase-choice'),
    scheduleRealTimeTask: vi.fn((delayMs: number, callback: () => void) => {
      const timer = setTimeout(callback, delayMs);
      return () => clearTimeout(timer);
    }),
  } satisfies CultureGameLoopFake;

  TestBed.configureTestingModule({
    providers: [
      CultureEventService,
      { provide: DataService, useValue: data },
      { provide: GameStateService, useValue: gameState },
      { provide: GameLoopService, useValue: gameLoop },
      { provide: EventBusService, useValue: eventBus },
      { provide: TechTreeService, useValue: techTreeService },
      { provide: TerraformingService, useValue: terraformingService },
      { provide: DebugService, useValue: { mercuryBaseAvailable: () => false } },
      { provide: SimulationCommandBoundaryService, useValue: {
        synchronize: vi.fn(() => options.commandBoundarySynchronizes ?? true),
      } },
    ],
  });

  const service = TestBed.inject(CultureEventService);
  return { service, gameState, data, eventBus, terraformingService, techTreeService, gameLoop };
}

