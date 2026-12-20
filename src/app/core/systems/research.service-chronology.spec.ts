import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ResearchNode } from '@app/core/models';
import researchNodesJson from '../../../../public/data/research-tracks.json';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ResearchService } from './research.service';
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

  it('processes multiple missed completions in due-year order, not active-track order', () => {
    const gameState = makeGameStateFake({ gameYear: 2045, activeResearch: [
      makeActiveTrack({ trackId: 'later', startYear: 2036 }),
      makeActiveTrack({ trackId: 'earlier', startYear: 2030 }),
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
      ['earlier', 2040],
      ['later', 2041],
    ]);
  });

  it('dates the real Fusion Drives transport unlock at its historical completion year', () => {
    const { state } = setupTimeline(false);
    const nodes = researchNodesJson as ResearchNode[];
    const drives = nodes.find((node) => node.id === 'earth_fusion_drives');
    if (!drives) throw new Error('Missing authored Fusion Drives track');
    const data = TestBed.inject(DataService);
    vi.spyOn(data, 'getResearchNode').mockImplementation((id) =>
      id === drives.id ? drives : undefined);
    vi.spyOn(data, 'getTechNode').mockReturnValue(undefined);
    TestBed.inject(ResearchService);

    const startYear = state.gameYear();
    state.startResearch(drives.id, 'earth', startYear, 'default-1');
    for (let offset = 0; offset < drives.durationYears; offset += 1) state.advanceYear();
    TestBed.tick();

    expect(state.completedResearchYears()[drives.id]).toBe(startYear + drives.durationYears);
    expect(state.completedTechs()).toContain(drives.id);
  });
});
