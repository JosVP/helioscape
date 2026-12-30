import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ResearchNode } from '@app/core/models';
import { isTimedResearchNode } from '@app/core/models/research-track.model';
import researchNodesJson from '../../../../public/data/research-tracks.json';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MERCURY_OPENING_MISSION_ID } from '@app/core/models/mercury-opening.model';
import { RESEARCH_SLOT } from '@app/core/services/game-state/research-state.selectors';
import { ResearchService } from './research.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { TechTreeService } from './tech-tree.service';
import { makeActiveTrack, makeDataFake, makeEventBusFake, makeGameStateFake,
  makeTechTreeFake, makeTrackDef } from './research.service.spec-helpers';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';
import { setupTimeline } from './timeline-reconciliation.spec-fixtures';

describe('research chronology', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('records the supplied processing year rather than the current clock year', () => {
    const gameState = makeGameStateFake({ gameYear: 2036,
      activeResearch: [makeActiveTrack({ startYear: 2028 })] });
    TestBed.configureTestingModule({ providers: [
      ResearchService,
      { provide: GameStateService, useValue: gameState },
      { provide: DataService, useValue: makeDataFake([makeTrackDef({ durationYears: 5 })]) },
      { provide: EventBusService, useValue: makeEventBusFake() },
      { provide: TechTreeService, useValue: makeTechTreeFake() },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
    ] });

    TestBed.inject(ResearchService).processYear(2033);

    expect(gameState.completeResearch).toHaveBeenCalledWith('test_track', 2033);
    expect(TestBed.inject(TechTreeService).completeNodeResearch)
      .toHaveBeenCalledWith('mars', 'test_track', 2033);
  });

  it('uses the first due year after skipped ticks and preserves paused work', () => {
    const gameState = makeGameStateFake({ gameYear: 2040,
      activeResearch: [makeActiveTrack({ startYear: 2031, elapsedBeforeStart: 2 })] });
    TestBed.configureTestingModule({ providers: [
      ResearchService,
      { provide: GameStateService, useValue: gameState },
      { provide: DataService, useValue: makeDataFake([makeTrackDef({ durationYears: 5 })]) },
      { provide: EventBusService, useValue: makeEventBusFake() },
      { provide: TechTreeService, useValue: makeTechTreeFake() },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
    ] });

    TestBed.inject(ResearchService).processYear(2040);

    expect(gameState.completeResearch).toHaveBeenCalledWith('test_track', 2034);
    expect(TestBed.inject(TechTreeService).completeNodeResearch)
      .toHaveBeenCalledWith('mars', 'test_track', 2034);
  });

  it('processes only the running project after skipped years', () => {
    const gameState = makeGameStateFake({ gameYear: 2045, activeResearch: [
      makeActiveTrack({ trackId: 'later', startYear: 2036 }),
      makeActiveTrack({ trackId: 'earlier', startYear: 2030, isPaused: true, elapsedBeforeStart: 9 }),
    ] });
    TestBed.configureTestingModule({ providers: [
      ResearchService,
      { provide: GameStateService, useValue: gameState },
      { provide: DataService, useValue: makeDataFake([
        makeTrackDef({ id: 'later', durationYears: 5 }),
        makeTrackDef({ id: 'earlier', durationYears: 10 }),
      ]) },
      { provide: EventBusService, useValue: makeEventBusFake() },
      { provide: TechTreeService, useValue: makeTechTreeFake() },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
    ] });

    TestBed.inject(ResearchService).processYear(2045);

    expect(gameState.completeResearch.mock.calls).toEqual([
      ['later', 2041],
    ]);
  });

  it('dates the real Fusion Drives transport unlock at its historical completion year', () => {
    const { state } = setupTimeline(false);
    const nodes = researchNodesJson as ResearchNode[];
    const drives = nodes.find((node) => node.id === 'earth_fusion_drives');
    if (!isTimedResearchNode(drives)) throw new Error('Missing authored Fusion Drives track');
    const data = TestBed.inject(DataService);
    vi.spyOn(data, 'getResearchNode').mockImplementation((id) =>
      id === drives.id ? drives : undefined);
    vi.spyOn(data, 'getTechNode').mockReturnValue(undefined);
    TestBed.inject(ResearchService);

    const startYear = state.gameYear();
    state.setPaused(false);
    expect(state.commitMercuryOpeningMission(state.timelineRevision())).not.toBeNull();
    expect(state.startResearch(drives.id, 'earth')).toBe(true);
    for (let offset = 0; offset < drives.durationYears; offset += 1) state.advanceYear();
    TestBed.tick();

    expect(state.completedResearchYears()[drives.id]).toBe(startYear + drives.durationYears);
    expect(state.completedTechs()).toContain(drives.id);
  });

  it('clears redundant work when an authored effect grants the technology directly', () => {
    const { state } = setupTimeline(false);
    const node = makeDataFake([makeTrackDef()]).getResearchNode('test_track');
    vi.spyOn(TestBed.inject(DataService), 'getResearchNode').mockReturnValue(node);
    state.setPaused(false);
    state.commitMercuryOpeningMission(state.timelineRevision());
    expect(state.startResearch('test_track', 'mars')).toBe(true);
    state.pauseResearch('test_track');
    state.unlockTech('test_track');
    expect(state.activeResearch()).toEqual([]);
    expect(state.completedTechs()).toContain('test_track');
    expect(state.completedResearchYears()).not.toHaveProperty('test_track');
  });

  it.each(['stepped', 'catch-up'])('runs one project at high population with %s time', (mode) => {
    const { state } = setupTimeline(false);
    const nodes = researchNodesJson as ResearchNode[];
    const opening = nodes.find(node => node.openingAction);
    const solar = nodes.filter(isTimedResearchNode).find(node => node.id === 'earth_fusion_science');
    const dome = nodes.filter(isTimedResearchNode).find(node => node.id === 'earth_dome_habitat');
    if (!opening || !solar || !dome) {
      throw new Error('Expected authored opening research.');
    }
    const data = TestBed.inject(DataService);
    const collaborative = { ...dome, collaborative: true };
    vi.spyOn(data, 'getResearchNode').mockImplementation(id =>
      [opening, solar, collaborative].find(node => node.id === id));
    vi.spyOn(data, 'getTechNode').mockImplementation(id => {
      const node = data.getResearchNode(id);
      return isTimedResearchNode(node) ? { ...node, rpCost: 0 } : undefined;
    });
    const research = TestBed.inject(ResearchService);
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const progress = (years: number): void => {
      if (mode === 'stepped') {
        for (let index = 0; index < years; index++) {
          state.recordSimulationClock(0, 12);
          coordinator.drainPendingMonths();
        }
      } else {
        state.recordSimulationClock(0, 12 * years);
        coordinator.drainPendingMonths();
      }
    };
    const saved = state.serialise();
    state.hydrate({ ...saved, isPaused: false, planets: {
      ...saved.planets,
      mars: { ...saved.planets['mars'], population: 2_000_000 },
      venus: { ...saved.planets['venus'], population: 2_000_000 },
    } });
    research.startTrack(solar.id, 'earth');
    expect(state.startResearch(solar.id, 'earth')).toBe(false);
    expect(state.activeResearch()).toEqual([]);
    state.unlockTech(MERCURY_OPENING_MISSION_ID);
    expect(state.completedTechs()).not.toContain(MERCURY_OPENING_MISSION_ID);
    expect(state.commitMercuryOpeningMission(state.timelineRevision())).not.toBeNull();
    expect(state.startResearch(MERCURY_OPENING_MISSION_ID, 'earth')).toBe(false);
    research.startTechTrack(solar.id, 'earth');
    expect(state.activeResearch()).toMatchObject([{ trackId: solar.id, slotId: RESEARCH_SLOT.id }]);
    expect(state.startResearch(dome.id, 'earth')).toBe(false);
    progress(3);
    research.pauseTrack(solar.id);
    expect(state.activeResearch()).toMatchObject([{ trackId: solar.id, slotId: null, elapsedBeforeStart: 3 }]);
    research.startTrack(dome.id, 'earth');
    expect(state.activeResearch()).toMatchObject([
      { trackId: solar.id, slotId: null }, { trackId: dome.id, slotId: RESEARCH_SLOT.id },
    ]);
    expect(state.resumeResearch(solar.id)).toBe(false);
    expect(state.visibleResearchSlots()).toHaveLength(1);
    const switched = state.serialise();
    expect(() => state.hydrate({ ...switched, activeResearch: switched.activeResearch.map(track =>
      ({ ...track, isPaused: false, slotId: RESEARCH_SLOT.id })) })).toThrow('invalid research state');
    expect(state.activeResearch()).toEqual(switched.activeResearch);
    state.hydrate(structuredClone(switched));
    progress(dome.durationYears + 2);
    expect(state.completedResearchYears()[dome.id]).toBe(switched.gameYear + dome.durationYears);
    expect(state.activeResearch()).toMatchObject([{ trackId: solar.id, slotId: null, elapsedBeforeStart: 3 }]);
    research.resumeTrack(solar.id);
    const resumedYear = state.gameYear();
    progress(solar.durationYears - 2);
    expect(state.completedResearchYears()[solar.id]).toBe(resumedYear + solar.durationYears - 3);
    expect(state.activeResearch()).toEqual([]);
  });
});
