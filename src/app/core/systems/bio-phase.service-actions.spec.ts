import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BioPhaseService } from './bio-phase.service';
import type { BioPhaseDef } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import type { BioPhaseEvent, BioPhaseState, PlanetBioState } from '@app/core/models';
import {
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makePhaseDef,
  makePhaseState,
  makePlanetBioState,
} from './bio-phase.service.spec-helpers';

describe('BioPhaseService actions and ticks', () => {
  let service: BioPhaseService;
  let gameState: ReturnType<typeof makeGameStateFake>;
  let data: ReturnType<typeof makeDataFake>;
  let eventBus: ReturnType<typeof makeEventBusFake>;

  function setup(
    defs: Record<string, BioPhaseDef[]> = {},
    gameStateOpts: Parameters<typeof makeGameStateFake>[0] = {},
  ): void {
    gameState = makeGameStateFake(gameStateOpts);
    data = makeDataFake(defs);
    eventBus = makeEventBusFake();

    TestBed.configureTestingModule({
      providers: [
        BioPhaseService,
        { provide: DataService, useValue: data },
        { provide: GameStateService, useValue: gameState },
        { provide: EventBusService, useValue: eventBus },
      ],
    });

    service = TestBed.inject(BioPhaseService);
  }

  beforeEach(() => TestBed.resetTestingModule());

  describe('applyAction()', () => {
    it('transitions available phase to running on first action and emits bioPhaseStarted$', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'available' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases, gameYear: 2033 });
      eventBus.bioPhaseStarted$.subscribe((e) => emitted.push(e));

      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).toHaveBeenCalledWith('mars', 0, {
        actionsTaken: ['seed_cyanobacteria'],
        status: 'running',
        startedYear: 2033,
      });
      expect(emitted).toEqual([{ planetId: 'mars', phaseId: 'mars-bio-1' }]);
    });

    it('appends action on running phase without changing status or emitting', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria', 'add_perchlorate_reducers'] });
      const phase = makePhaseState({ status: 'running', actionsTaken: ['seed_cyanobacteria'] });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases });
      eventBus.bioPhaseStarted$.subscribe((e) => emitted.push(e));

      service.applyAction('mars', 0, 'add_perchlorate_reducers');

      expect(gameState.updateBioPhase).toHaveBeenCalledWith('mars', 0, {
        actionsTaken: ['seed_cyanobacteria', 'add_perchlorate_reducers'],
      });
      expect(emitted.length).toBe(0);
    });

    it('rejects an unknown actionId without mutation', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'available' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'unknown_action');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });

    it('rejects a duplicate actionId without mutation', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'running', actionsTaken: ['seed_cyanobacteria'] });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });

    it('does not mutate a locked phase', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'locked' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });

    it('does not mutate a complete phase', () => {
      const def = makePhaseDef({ id: 'mars-bio-1', actions: ['seed_cyanobacteria'] });
      const phase = makePhaseState({ status: 'complete' });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      service.applyAction('mars', 0, 'seed_cyanobacteria');

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // sendRequest
  // -------------------------------------------------------------------------

  describe('sendRequest()', () => {
    it('delegates to gameState.addBioRequest with correct args', () => {
      setup({});
      service.sendRequest('mars', 'req_seed_delivery');
      expect(gameState.addBioRequest).toHaveBeenCalledWith('mars', 'req_seed_delivery');
    });
  });

  // -------------------------------------------------------------------------
  // _tickRunningPhases
  // -------------------------------------------------------------------------

  describe('_tickRunningPhases (via effect)', () => {
    it('increments progressYears by 1 per tick', () => {
      const def = makePhaseDef();
      const phase = makePhaseState({ status: 'running', durationYears: 20, actionsTaken: ['seed_cyanobacteria'] });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      setup({ mars: [def] }, { bioPhases });
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      const progressCall = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.find(
        (args: unknown[]) => (args[2] as Partial<BioPhaseState>).progressYears !== undefined
      );
      expect((progressCall?.[2] as Partial<BioPhaseState>).progressYears).toBe(1);
    });

    it('applies no speedup with 1 action (effectiveDuration = durationYears)', () => {
      // 1 action → speedup = 0 → effective = 20. Set progressYears to 19 so tick completes it.
      const def = makePhaseDef({ completeCeId: 'ce_mars_bio_1_complete' });
      const phase = makePhaseState({
        status: 'running',
        durationYears: 20,
        progressYears: 19,
        actionsTaken: ['seed_cyanobacteria'],
      });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases });
      eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(emitted.length).toBe(1);
    });

    it('applies 16% speedup with 3 actions (effectiveDuration = durationYears × 0.84)', () => {
      // 3 actions → speedup = (3-1)*0.08 = 0.16 → effective = 20 * 0.84 = 16.8
      // Set progressYears to 16 so tick (→17) crosses 16.8.
      const def = makePhaseDef();
      const phase = makePhaseState({
        status: 'running',
        durationYears: 20,
        progressYears: 16,
        actionsTaken: ['a1', 'a2', 'a3'],
      });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases });
      eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(emitted.length).toBe(1);
    });

    it('caps speedup at 40% regardless of action count', () => {
      // 8 actions → (8-1)*0.08 = 0.56 → capped to 0.40 → effective = 20 * 0.60 = 12
      // Set progressYears to 11 so tick (→12) crosses 12.
      const def = makePhaseDef();
      const phase = makePhaseState({
        status: 'running',
        durationYears: 20,
        progressYears: 11,
        actionsTaken: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'],
      });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases });
      eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(emitted.length).toBe(1);
    });

    it('does not complete a phase before effectiveDuration is reached', () => {
      const def = makePhaseDef();
      const phase = makePhaseState({
        status: 'running',
        durationYears: 20,
        progressYears: 0,
        actionsTaken: ['seed_cyanobacteria'],
      });
      const bioPhases = { mars: makePlanetBioState([phase]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def] }, { bioPhases });
      eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(emitted.length).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // _completePhase
  // -------------------------------------------------------------------------

  describe('_completePhase (via tick completion)', () => {
    function setupCompletionScenario(defOverrides: Partial<BioPhaseDef> = {}) {
      const def = makePhaseDef({ ...defOverrides });
      // progressYears = durationYears - 1 so that one tick completes it (no speedup with 1 action).
      const phase = makePhaseState({
        status: 'running',
        durationYears: 20,
        progressYears: 19,
        actionsTaken: ['seed_cyanobacteria'],
      });
      const bioPhases = { mars: makePlanetBioState([phase]) };
      setup({ mars: [def] }, { bioPhases, gameYear: 2080 });
    }

    it('updates status to complete and sets completedYear', () => {
      setupCompletionScenario();
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      const completeCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
        (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'complete'
      );
      expect(completeCalls.length).toBe(1);
      // The phase completes during the first tick (initial gameYear = 2080).
      expect((completeCalls[0][2] as Partial<BioPhaseState>).completedYear).toBe(2080);
    });

    it('calls unlockTech when spilloverTech is defined', () => {
      setupCompletionScenario({ spilloverTech: 'mars_early_biosphere' });
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(gameState.unlockTech).toHaveBeenCalledWith('mars_early_biosphere');
    });

    it('does not call unlockTech when spilloverTech is undefined', () => {
      setupCompletionScenario({ spilloverTech: undefined });
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(gameState.unlockTech).not.toHaveBeenCalled();
    });

    it('emits bioPhaseCompleted$ with correct payload', () => {
      const emitted: BioPhaseEvent[] = [];
      setupCompletionScenario({ id: 'mars-bio-1' });
      eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(emitted).toEqual([{ planetId: 'mars', phaseId: 'mars-bio-1' }]);
    });
  });
});
