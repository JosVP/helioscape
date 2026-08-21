// @vitest-environment jsdom

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import {
  makeDataMock,
  makeEventBusMock,
  makeGameStateMock,
  makePlanetState,
  makeTerraformingState,
} from '../terraforming.service.spec-helpers';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingVenusService } from './terraforming-venus.service';
import { MercuryBuildService } from '../mercury-build.service';
import { LogisticsService } from '../logistics.service';

describe('TerraformingVenusService crashEuropa debug flag', () => {
  const crashEuropa = signal(false);
  const disableStartingGate = signal(false);
  const mercuryBaseAvailable = signal(false);

  function setup(): {
    gameState: ReturnType<typeof makeGameStateMock>;
    events: Array<{ eventId: string; priority?: boolean }>;
  } {
    const gameState = makeGameStateMock({
      gameYear: 2033,
      terraforming: {
        venus: makeTerraformingState({
          planetId: 'venus',
          currentPhaseId: 'venus_opening_decision',
          venusOpeningDecision: null,
        }),
      },
      planets: { venus: makePlanetState({ id: 'venus' as 'mars' }) },
      unlockedPlanets: ['venus'],
    });
    const planetUnlocks = signal({
      venus: { planetId: 'venus', status: 'unlocked' as const, unlockedYear: 2033, firedFlags: [] },
    });
    const eventBus = makeEventBusMock();
    const events: Array<{ eventId: string; priority?: boolean }> = [];
    eventBus.cultureEventRequested$.subscribe((event) => events.push(event));

    TestBed.configureTestingModule({
      providers: [
        TerraformingVenusService,
        {
          provide: DebugService,
          useValue: {
            crashEuropa: crashEuropa.asReadonly(),
            disableTerraformingStartingGate: disableStartingGate.asReadonly(),
            mercuryBaseAvailable: mercuryBaseAvailable.asReadonly(),
          },
        },
        { provide: GameStateService, useValue: { ...gameState, planetUnlocks: planetUnlocks.asReadonly() } },
        { provide: DataService, useValue: makeDataMock() },
        { provide: EventBusService, useValue: eventBus },
        {
          provide: MercuryBuildService,
          useValue: { countQueuedAndBuilt: vi.fn(() => 0), queueComponent: vi.fn(() => true) },
        },
        { provide: LogisticsService, useValue: { isOperational: vi.fn(() => false) } },
        {
          provide: TerraformingProgressionService,
          useValue: {
            ensurePlanetStateSeeded: vi.fn(),
            computeEffectiveDuration: vi.fn(() => 100),
          },
        },
      ],
    });
    TestBed.inject(TerraformingVenusService);
    TestBed.flushEffects();
    return { gameState, events };
  }

  afterEach(() => {
    crashEuropa.set(false);
    disableStartingGate.set(false);
    mercuryBaseAvailable.set(false);
    TestBed.resetTestingModule();
  });

  it('does not crash Europa when only crashEuropa is enabled', () => {
    crashEuropa.set(true);
    const { gameState } = setup();

    expect(gameState.authoriseEuropa).not.toHaveBeenCalled();
    expect(gameState.setEuropaImpacted).not.toHaveBeenCalled();
  });

  it('does not crash Europa when only the starting gate is disabled', () => {
    disableStartingGate.set(true);
    const { gameState } = setup();

    expect(gameState.authoriseEuropa).not.toHaveBeenCalled();
    expect(gameState.setEuropaImpacted).not.toHaveBeenCalled();
  });

  it('crashes Europa and shows the impact event when both flags are enabled', () => {
    crashEuropa.set(true);
    disableStartingGate.set(true);
    const { gameState, events } = setup();

    expect(gameState.setVenusOpeningDecision).toHaveBeenCalledWith('europa_impact');
    expect(gameState.authoriseEuropa).toHaveBeenCalledWith(2033);
    expect(gameState.setEuropaImpacted).toHaveBeenCalled();
    expect(events).toEqual([{ eventId: 'ce_venus_europa_impact', priority: true }]);
    expect(gameState.setTerraformingPhase).toHaveBeenCalledWith(
      'venus',
      'venus_phase_1_cooling',
      2033,
      100,
      expect.anything(),
    );
  });
});
