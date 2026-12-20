import { TestBed } from '@angular/core/testing';
import { describe, it, expect, afterEach } from 'vitest';
import { ResearchService } from './research.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { TechTreeService } from './tech-tree.service';
import type { ResearchTrack, ResearchTrackStartedEvent, TechNode } from '@app/core/models';
import {
  makeActiveTrack,
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makeTechNode,
  makeTechTreeFake,
  makeTrackDef,
} from './research.service.spec-helpers';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';

describe('ResearchService actions', () => {
  let service: ResearchService;
  let gameState: ReturnType<typeof makeGameStateFake>;
  let data: ReturnType<typeof makeDataFake>;
  let eventBus: ReturnType<typeof makeEventBusFake>;
  let techTree: ReturnType<typeof makeTechTreeFake>;

  function setup(
    tracks: ResearchTrack[] = [],
    gameStateOpts: Parameters<typeof makeGameStateFake>[0] = {},
    techNodes: TechNode[] = [],
  ): void {
    gameState = makeGameStateFake(gameStateOpts);
    data = makeDataFake(tracks, techNodes);
    eventBus = makeEventBusFake();
    techTree = makeTechTreeFake();

    TestBed.configureTestingModule({
      providers: [
        ResearchService,
        { provide: DataService, useValue: data },
        { provide: GameStateService, useValue: gameState },
        { provide: EventBusService, useValue: eventBus },
        { provide: TechTreeService, useValue: techTree },
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      ],
    });

    service = TestBed.inject(ResearchService);
  }

  afterEach(() => TestBed.resetTestingModule());

  describe('startTrack()', () => {
    it('calls resumeTrack when the track is currently paused', () => {
      const trackDef   = makeTrackDef({ rpCost: 20 });
      const pausedTrack = makeActiveTrack({ isPaused: true });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
        activeResearch:  [pausedTrack],
      });
      techTree.canUnlock.mockReturnValue(true);

      service.startTrack('test_track', 'mars');

      expect(gameState.resumeResearch).toHaveBeenCalledWith('test_track', 'earth_core_1');
      expect(gameState.startResearch).not.toHaveBeenCalled();
    });

    it('calls gameState.startResearch with startYear for a valid new track', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
        gameYear:        2040,
      });
      techTree.canUnlock.mockReturnValue(true);

      service.startTrack('test_track', 'mars');

      expect(gameState.startResearch).toHaveBeenCalledWith('test_track', 'mars', 2040, 'earth_core_1');
    });

    it('emits researchTrackStarted$ for a valid new track', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
      });
      techTree.canUnlock.mockReturnValue(true);
      const emitted: ResearchTrackStartedEvent[] = [];
      eventBus.researchTrackStarted$.subscribe((event) => emitted.push(event));

      service.startTrack('test_track', 'mars');

      expect(emitted).toEqual([{ trackId: 'test_track', planetId: 'mars' }]);
    });

    it('emits researchTrackStarted$ when resuming a paused track', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        completedTechs:  ['prereq_tech'],
        activeResearch:  [makeActiveTrack({ isPaused: true, planetId: 'mars' })],
      });
      techTree.canUnlock.mockReturnValue(true);
      const emitted: ResearchTrackStartedEvent[] = [];
      eventBus.researchTrackStarted$.subscribe((event) => emitted.push(event));

      service.startTrack('test_track', 'mars');

      expect(emitted).toEqual([{ trackId: 'test_track', planetId: 'mars' }]);
    });

    it('is a no-op when canStartTrack returns false', () => {
      const trackDef = makeTrackDef();
      setup([trackDef], { completedTechs: [] });
      const emitted: ResearchTrackStartedEvent[] = [];
      eventBus.researchTrackStarted$.subscribe((event) => emitted.push(event));

      service.startTrack('test_track', 'mars');

      expect(gameState.startResearch).not.toHaveBeenCalled();
      expect(emitted).toEqual([]);
    });
  });

  // -------------------------------------------------------------------------
  // startTechTrack
  // -------------------------------------------------------------------------

  describe('startTechTrack()', () => {
    it('emits researchTrackStarted$ for a valid tech node track', () => {
      const node = makeTechNode({ id: 'test_node', planet: 'earth', rpCost: 20 });
      setup([], {}, [node]);
      techTree.canUnlock.mockReturnValue(true);
      const emitted: ResearchTrackStartedEvent[] = [];
      eventBus.researchTrackStarted$.subscribe((event) => emitted.push(event));

      service.startTechTrack('test_node', 'earth');

      expect(gameState.startResearch).toHaveBeenCalledWith('test_node', 'earth', 2033, 'earth_core_1');
      expect(emitted).toEqual([{ trackId: 'test_node', planetId: 'earth' }]);
    });

    it('does not emit researchTrackStarted$ when the tech node cannot start', () => {
      const node = makeTechNode({ id: 'test_node', planet: 'earth', rpCost: 20 });
      setup([], {
        activeResearch: [
          makeActiveTrack({ trackId: 'a', slotId: 'earth_core_1' }),
          makeActiveTrack({ trackId: 'b', slotId: 'earth_core_2' }),
        ],
      }, [node]);
      techTree.canUnlock.mockReturnValue(true);
      const emitted: ResearchTrackStartedEvent[] = [];
      eventBus.researchTrackStarted$.subscribe((event) => emitted.push(event));

      service.startTechTrack('test_node', 'earth');

      expect(gameState.startResearch).not.toHaveBeenCalled();
      expect(emitted).toEqual([]);
    });
  });

  // -------------------------------------------------------------------------
  // pauseTrack
  // -------------------------------------------------------------------------

  describe('pauseTrack()', () => {
    it('pauses a running track', () => {
      const trackDef = makeTrackDef();
      setup([trackDef], { activeResearch: [makeActiveTrack()] });

      service.pauseTrack('test_track');

      expect(gameState.pauseResearch).toHaveBeenCalledWith('test_track');
    });

    it('is a no-op when the track is already paused', () => {
      const trackDef = makeTrackDef();
      setup([trackDef], { activeResearch: [makeActiveTrack({ isPaused: true })] });

      service.pauseTrack('test_track');

      expect(gameState.pauseResearch).not.toHaveBeenCalled();
    });

    it('is a no-op when the track is not in activeResearch', () => {
      setup([]);

      service.pauseTrack('test_track');

      expect(gameState.pauseResearch).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // resumeTrack
  // -------------------------------------------------------------------------

  describe('resumeTrack()', () => {
    it('resumes a paused track when capacity is available', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        activeResearch:  [makeActiveTrack({ isPaused: true })],
        usedRpCapacity:  0,
        totalRpCapacity: 60,
      });

      service.resumeTrack('test_track');

      expect(gameState.resumeResearch).toHaveBeenCalledWith('test_track', 'earth_core_1');
    });

    it('is a no-op when no research slot is free', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        activeResearch:  [
          makeActiveTrack({ isPaused: true }),
          makeActiveTrack({ trackId: 'a', slotId: 'earth_core_1' }),
          makeActiveTrack({ trackId: 'b', slotId: 'earth_core_2' }),
        ],
      });

      service.resumeTrack('test_track');

      expect(gameState.resumeResearch).not.toHaveBeenCalled();
    });

    it('is a no-op when the track is not paused', () => {
      const trackDef = makeTrackDef({ rpCost: 20 });
      setup([trackDef], {
        activeResearch:  [makeActiveTrack({ isPaused: false })],
        usedRpCapacity:  0,
        totalRpCapacity: 60,
      });

      service.resumeTrack('test_track');

      expect(gameState.resumeResearch).not.toHaveBeenCalled();
    });

    it('is a no-op when the track is not in activeResearch', () => {
      setup([]);

      service.resumeTrack('test_track');

      expect(gameState.resumeResearch).not.toHaveBeenCalled();
    });
  });
});
