import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { CultureEvent, CultureEventEntry, CultureEventRequest } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { DebugService } from '@app/core/services/debug.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { CultureEventService } from './culture-event.service';
import { TerraformingService } from './terraforming.service';
import { makeCultureEvent, makeTerraformingServiceFake } from './culture-event.service.spec-helpers';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';

export function request(id: string, eventId = 'ce_shared'): CultureEventRequest {
  return { eventId, occurrenceId: `${eventId}:${id}:highly_developed`,
    context: { kind: 'settlement', planetId: 'mars', settlementId: id, settlementName: id } };
}

export function entry(id: string, eventId = 'ce_shared'): CultureEventEntry {
  return { ...request(id, eventId), queuedAtYear: 2040, priority: false, wasInterrupted: false };
}

export function setup(overrides: Partial<CultureEvent> = {}) {
  const template = makeCultureEvent({ id: 'ce_shared', title: '{settlementName} Comes of Age',
    narratorText: 'We celebrate {settlementName}.', trigger: { type: 'scripted' },
    choices: [{ id: 'celebrate', label: 'We remember {settlementName}.', tag: 'naturalist', effects: [] }], ...overrides });
  const gameLoop = { pauseFor: vi.fn(), resumeFor: vi.fn(),
    scheduleRealTimeTask: vi.fn((_delayMs: number, _callback: () => void) => vi.fn()) };
  const terraforming = makeTerraformingServiceFake();
  const audio = { isInitialised: vi.fn(() => true), playSfx: vi.fn() };
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: { getAllCultureEvents: () => [template],
      getCultureEvent: (id: string) => id === template.id ? template : undefined } },
    { provide: GameLoopService, useValue: gameLoop },
    { provide: AudioService, useValue: audio },
    { provide: DebugService, useValue: { mercuryBaseAvailable: () => false } },
    { provide: TerraformingService, useValue: terraforming },
    NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
  ] });
  const state = TestBed.inject(GameStateService);
  state.hydrate(currentSaveFixture());
  return { connect: () => TestBed.inject(CultureEventService), state, template,
    bus: TestBed.inject(EventBusService), gameLoop, terraforming, audio };
}