import { TestBed } from '@angular/core/testing';
import { describe, it, expect, afterEach } from 'vitest';
import { ResearchService } from './research.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { TechTreeService } from './tech-tree.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';
import type { ResearchTrack, ResearchTrackStartedEvent, TechEffect, TechNode } from '@app/core/models';
import {
  makeActiveTrack,
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makeTechNode,
  makeTechTreeFake,
  makeTrackDef,
} from './research.service.spec-helpers';

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('ResearchService', () => {
  let service: ResearchService;
  let gameState: ReturnType<typeof makeGameStateFake>;
  let data: ReturnType<typeof makeDataFake>;
  let eventBus: ReturnType<typeof makeEventBusFake>;
  let techTree: ReturnType<typeof makeTechTreeFake>;

  function setup(
    tracks: ResearchTrack[] = [],
    gameStateOpts: Parameters<typeof makeGameStateFake>[0] = {},
    techNodes: TechNode[] = [],
  ) {
    gameState = makeGameStateFake(gameStateOpts);
    data      = makeDataFake(tracks, techNodes);
    eventBus  = makeEventBusFake();
    techTree  = makeTechTreeFake();

    TestBed.configureTestingModule({
      providers: [
        ResearchService,
        { provide: DataService,      useValue: data },
        { provide: GameStateService, useValue: gameState },
        { provide: EventBusService,  useValue: eventBus },
        { provide: TechTreeService,  useValue: techTree },
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      ],
    });

    service = TestBed.inject(ResearchService);
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('processYear (via effect on gameYear)', () => {
    it('skips paused tracks', () => {
      const trackDef   = makeTrackDef({ durationYears: 10 });
      const activeTrack = makeActiveTrack({ isPaused: true, startYear: 2030, elapsedBeforeStart: 2 });

      setup([trackDef], { activeResearch: [activeTrack], gameYear: 2033 });
      TestBed.flushEffects();
      gameState._advanceYear();
      TestBed.flushEffects();

      expect(gameState.completeResearch).not.toHaveBeenCalled();
    });

    it('completes a track when elapsed years reaches durationYears', () => {
      // startYear 2028, elapsedBeforeStart 0, durationYears 5
      // at year 2033: elapsed = 2033 - 2028 = 5 >= 5 → complete
      const trackDef    = makeTrackDef({ durationYears: 5 });
      const activeTrack = makeActiveTrack({ startYear: 2028, elapsedBeforeStart: 0 });

      setup([trackDef], { activeResearch: [activeTrack], gameYear: 2033 });
      service.processYear(2033);
      TestBed.flushEffects();

      expect(gameState.completeResearch).toHaveBeenCalledWith('test_track', 2033);
    });

    it('does not complete a track when elapsed is below durationYears', () => {
      // startYear 2030, durationYears 5
      // at year 2033: elapsed = 3 < 5 → no completion
      const trackDef    = makeTrackDef({ durationYears: 5 });
      const activeTrack = makeActiveTrack({ startYear: 2030, elapsedBeforeStart: 0 });

      setup([trackDef], { activeResearch: [activeTrack], gameYear: 2033 });
      TestBed.flushEffects();

      expect(gameState.completeResearch).not.toHaveBeenCalled();
    });

    it('counts elapsedBeforeStart when paused then resumed', () => {
      // 2 years elapsed before pause, resumed at 2031, durationYears 5
      // at year 2034: total = 2 + (2034 - 2031) = 5 → complete
      const trackDef    = makeTrackDef({ durationYears: 5 });
      const activeTrack = makeActiveTrack({ startYear: 2031, elapsedBeforeStart: 2 });

      setup([trackDef], { activeResearch: [activeTrack], gameYear: 2034 });
      service.processYear(2034);
      TestBed.flushEffects();

      expect(gameState.completeResearch).toHaveBeenCalledWith('test_track', 2034);
    });

  });

  // -------------------------------------------------------------------------
  // _completeTrack (indirectly via processYear completion)
  // -------------------------------------------------------------------------

  describe('_completeTrack (via processYear)', () => {
    it('delegates completed canonical research effects to TechTreeService', () => {
      const effect: TechEffect = { type: 'unlock_tech', target: 'some_tech' };
      const trackDef    = makeTrackDef({ durationYears: 5, onCompleteEffects: [effect] });
      const activeTrack = makeActiveTrack({ startYear: 2028, elapsedBeforeStart: 0, planetId: 'mars' });

      setup([trackDef], { activeResearch: [activeTrack], gameYear: 2033 });
      service.processYear(2033);
      TestBed.flushEffects();

      expect(techTree.completeNodeResearch).toHaveBeenCalledWith('mars', 'test_track', 2033);
    });

    it('emits researchCompleted$ with the trackId', () => {
      const trackDef    = makeTrackDef({ durationYears: 5 });
      const activeTrack = makeActiveTrack({ startYear: 2028, elapsedBeforeStart: 0 });

      setup([trackDef], { activeResearch: [activeTrack], gameYear: 2033 });

      const emitted: string[] = [];
      eventBus.researchCompleted$.subscribe((id) => emitted.push(id));

      service.processYear(2033);
      TestBed.flushEffects();

      expect(emitted).toEqual(['test_track']);
    });
  });

  // -------------------------------------------------------------------------
  // canStartTrack
  // -------------------------------------------------------------------------

  describe('canStartTrack()', () => {
    it('returns false when the track is unknown', () => {
      setup([], { completedTechs: ['prereq_tech'] });
      expect(service.canStartTrack('nonexistent')).toBe(false);
    });

    it('returns false when prerequisites are not met', () => {
      const trackDef = makeTrackDef({ prerequisiteTech: 'prereq_tech' });
      setup([trackDef], { completedTechs: [] });
      techTree.canUnlock.mockReturnValue(false);
      expect(service.canStartTrack('test_track')).toBe(false);
    });

    it('returns false when the track is already completed', () => {
      const trackDef = makeTrackDef();
      setup([trackDef], { completedTechs: ['prereq_tech', 'test_track'] });
      techTree.canUnlock.mockReturnValue(true);
      expect(service.canStartTrack('test_track')).toBe(false);
    });

    it('returns false when the track is already running (not paused)', () => {
      const trackDef   = makeTrackDef();
      const activeTrack = makeActiveTrack({ isPaused: false });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
        activeResearch:  [activeTrack],
        usedRpCapacity:  20,
        totalRpCapacity: 60,
      });
      expect(service.canStartTrack('test_track')).toBe(false);
    });

    it('returns false when no visible research slot is free', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
        activeResearch:  [
          makeActiveTrack({ trackId: 'a', slotId: 'earth_core_1' }),
          makeActiveTrack({ trackId: 'b', slotId: 'earth_core_2' }),
        ],
      });
      techTree.canUnlock.mockReturnValue(true);
      expect(service.canStartTrack('test_track')).toBe(false);
    });

    it('returns true when all conditions are met for a new track', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
      });
      techTree.canUnlock.mockReturnValue(true);
      expect(service.canStartTrack('test_track')).toBe(true);
    });

    it('returns true for a paused track even when used capacity is near limit', () => {
      const trackDef   = makeTrackDef({ rpCost: 20 });
      const pausedTrack = makeActiveTrack({ isPaused: true });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
        activeResearch:  [pausedTrack],
      });
      techTree.canUnlock.mockReturnValue(true);
      expect(service.canStartTrack('test_track')).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // startTrack
  // -------------------------------------------------------------------------

});
