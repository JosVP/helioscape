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

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('BioPhaseService', () => {
  let service: BioPhaseService;
  let gameState: ReturnType<typeof makeGameStateFake>;
  let data: ReturnType<typeof makeDataFake>;
  let eventBus: ReturnType<typeof makeEventBusFake>;

  function setup(
    defs: Record<string, BioPhaseDef[]> = {},
    gameStateOpts: Parameters<typeof makeGameStateFake>[0] = {},
  ) {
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
  describe('initNewGame()', () => {
    it('seeds phase 0 as available and phases 1-3 as locked', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const def2 = makePhaseDef({ id: 'mars-bio-2', nominalDurationYears: 25 });
      const def3 = makePhaseDef({ id: 'mars-bio-3', nominalDurationYears: 30 });
      const def4 = makePhaseDef({ id: 'mars-bio-4', nominalDurationYears: 35 });

      setup({ mars: [def1, def2, def3, def4] });
      service.initNewGame();

      const call = (gameState.setBioPhases as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<string, PlanetBioState>;
      expect(call['mars'].phases[0].status).toBe('available');
      expect(call['mars'].phases[1].status).toBe('locked');
      expect(call['mars'].phases[2].status).toBe('locked');
      expect(call['mars'].phases[3].status).toBe('locked');
      expect(gameState._setBioComposer).toHaveBeenCalledWith({});
    });

    it('seeds durationYears from nominalDurationYears', () => {
      const def = makePhaseDef({ nominalDurationYears: 42 });
      setup({ mars: [def] });
      service.initNewGame();

      const call = (gameState.setBioPhases as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<string, PlanetBioState>;
      expect(call['mars'].phases[0].durationYears).toBe(42);
    });

    it('seeds all component counters at zero / false', () => {
      setup({ mars: [makePhaseDef()] });
      service.initNewGame();

      const call = (gameState.setBioPhases as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<string, PlanetBioState>;
      const s = call['mars'];
      expect(s.odnBuilt).toBe(false);
      expect(s.bioreactorBatchesActive).toBe(0);
      expect(s.precipitationEnginesBuilt).toBe(0);
      expect(s.atmosphericCatalystShipsBuilt).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // _processYear — no-op guard
  // -------------------------------------------------------------------------

  describe('_processYear (via effect)', () => {
    it('does not call updateBioPhase when bioPhases is empty', () => {
      setup({}, { bioPhases: {} });
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(gameState.updateBioPhase).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // _checkAvailability
  // -------------------------------------------------------------------------

  describe('_checkAvailability (via effect)', () => {
    it('does not change phase 0 when already available', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const phase0 = makePhaseState({ status: 'available' });
      const bioPhases = { mars: makePlanetBioState([phase0]) };

      setup({ mars: [def1] }, { bioPhases });
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      // updateBioPhase should NOT be called with an availability change for index 0.
      const availCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
        (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'available'
      );
      expect(availCalls.length).toBe(0);
    });

    it('unlocks phase 1 when phase 0 is complete', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const def2 = makePhaseDef({ id: 'mars-bio-2', nominalDurationYears: 25 });

      const phase0 = makePhaseState({ status: 'complete', durationYears: 20 });
      const phase1 = makePhaseState({ status: 'locked', durationYears: 25 });
      const bioPhases = { mars: makePlanetBioState([phase0, phase1]) };

      const emitted: BioPhaseEvent[] = [];
      setup({ mars: [def1, def2] }, { bioPhases });
      eventBus.bioPhaseAvailable$.subscribe((e) => emitted.push(e));

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(gameState.updateBioPhase).toHaveBeenCalledWith('mars', 1, { status: 'available' });
      expect(emitted).toEqual([{ planetId: 'mars', phaseId: 'mars-bio-2' }]);
    });

    it('unlocks phase 1 when phase 0 reaches canStartAtPreviousPercent threshold', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const def2 = makePhaseDef({ id: 'mars-bio-2', canStartAtPreviousPercent: 0.5 });

      // Phase 0: 10/20 years = 50 % — exactly at threshold.
      const phase0 = makePhaseState({ status: 'running', durationYears: 20, progressYears: 10 });
      const phase1 = makePhaseState({ status: 'locked', durationYears: 25 });
      const bioPhases = { mars: makePlanetBioState([phase0, phase1]) };

      setup({ mars: [def1, def2] }, { bioPhases });

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(gameState.updateBioPhase).toHaveBeenCalledWith('mars', 1, { status: 'available' });
    });

    it('keeps phase 1 locked when phase 0 is below canStartAtPreviousPercent threshold', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const def2 = makePhaseDef({ id: 'mars-bio-2', canStartAtPreviousPercent: 0.5 });

      // Phase 0: 9/20 years = 45 % — below threshold.
      const phase0 = makePhaseState({ status: 'running', durationYears: 20, progressYears: 9 });
      const phase1 = makePhaseState({ status: 'locked' });
      const bioPhases = { mars: makePlanetBioState([phase0, phase1]) };

      setup({ mars: [def1, def2] }, { bioPhases });

      // Only flush the initial effect — this is the tick where progress is still 9/20 = 45%.
      // A second tick would advance progress to 10/20 = 50%, which would meet the threshold.
      TestBed.flushEffects();

      const availCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
        (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'available'
      );
      expect(availCalls.length).toBe(0);
    });

    it('keeps phase locked when required component is not built', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const def2 = makePhaseDef({
        id: 'mars-bio-2',
        requiresComponents: ['bioreactor'],
        canStartAtPreviousPercent: undefined,
      });

      const phase0 = makePhaseState({ status: 'complete', durationYears: 20 });
      const phase1 = makePhaseState({ status: 'locked' });
      // bioreactorBatchesActive = 0 → component not built
      const bioPhases = { mars: makePlanetBioState([phase0, phase1], { bioreactorBatchesActive: 0 }) };

      setup({ mars: [def1, def2] }, { bioPhases });

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      const availCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
        (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'available'
      );
      expect(availCalls.length).toBe(0);
    });

    it('keeps phase locked when required request has not been sent', () => {
      const def1 = makePhaseDef({ id: 'mars-bio-1' });
      const def2 = makePhaseDef({
        id: 'mars-bio-2',
        requiresRequest: 'req_seed_delivery',
        canStartAtPreviousPercent: undefined,
      });

      const phase0 = makePhaseState({ status: 'complete', durationYears: 20 });
      const phase1 = makePhaseState({ status: 'locked' });
      // requestsSent does not include 'req_seed_delivery'
      const bioPhases = { mars: makePlanetBioState([phase0, phase1], { requestsSent: [] }) };

      setup({ mars: [def1, def2] }, { bioPhases });

      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      const availCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
        (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'available'
      );
      expect(availCalls.length).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // applyAction
  // -------------------------------------------------------------------------

});
