import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ResearchComponent } from './research.component';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { RESEARCH_SLOT } from '@app/core/services/game-state/research-state.selectors';
import { ResearchService } from '@app/core/systems/research.service';
import { TechTreeService } from '@app/core/systems/tech-tree.service';
import type { ResearchTrack, ActiveResearchTrack } from '@app/core/models';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeTrackDef(overrides: Partial<ResearchTrack> = {}): ResearchTrack {
  return {
    id: 'track_a',
    displayName: 'Track Alpha',
    planet: 'mars',
    rpCost: 20,
    durationYears: 10,
    description: 'A track about stuff.',
    prerequisiteTech: 'prereq_tech',
    onCompleteEffects: [],
    ...overrides,
  };
}

function makeActiveTrack(overrides: Partial<ActiveResearchTrack> = {}): ActiveResearchTrack {
  return {
    trackId: 'track_a',
    planetId: 'mars',
    isPaused: false,
    slotId: overrides.isPaused ? null : RESEARCH_SLOT.id,
    startYear: 2050,
    elapsedBeforeStart: 0,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

const activeResearchSig   = signal<ActiveResearchTrack[]>([]);
const completedTechsSig   = signal<string[]>(['prereq_tech']);
const gameYearSig         = signal<number>(2050);
const launchedSig = signal(true);
const availableResearchSlotsSig = signal([RESEARCH_SLOT]);
const researchTracksSig   = signal<ResearchTrack[]>([makeTrackDef()]);

const mockGameState = {
  activeResearch:   activeResearchSig.asReadonly(),
  completedTechs:   completedTechsSig.asReadonly(),
  gameYear:         gameYearSig.asReadonly(),
  mercuryMissionLaunched: launchedSig,
};

const mockData = {
  getResearchTracksForPlanet: (_id: string) => researchTracksSig(),
  getResearchNode: () => ({ unlockCondition: 'Complete Prerequisite.' }),
};

const mockResearchService = {
  canStartTrack: () => launchedSig() && availableResearchSlotsSig().length > 0,
  startTrack: vi.fn<(trackId: string, planetId: string) => void>(),
  pauseTrack:  vi.fn<(trackId: string) => void>(),
  resumeTrack: vi.fn<(trackId: string) => void>(),
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

function setup(planetId = 'mars'): ResearchComponent {
  TestBed.configureTestingModule({
    providers: [
      { provide: GameStateService,  useValue: mockGameState },
      { provide: DataService,       useValue: mockData },
      { provide: TechTreeService, useValue: { canUnlock: () => completedTechsSig().includes('prereq_tech') } },
      { provide: ResearchService,   useValue: mockResearchService },
    ],
  });
  const component = TestBed.runInInjectionContext(() => new ResearchComponent());
  Object.defineProperty(component, 'planetId', {
    configurable: true,
    value: () => planetId,
  });
  return component;
}

beforeEach(() => {
  activeResearchSig.set([]);
  completedTechsSig.set(['prereq_tech']);
  gameYearSig.set(2050);
  launchedSig.set(true);
  availableResearchSlotsSig.set([RESEARCH_SLOT]);
  researchTracksSig.set([makeTrackDef()]);
  mockResearchService.startTrack.mockReset();
  mockResearchService.pauseTrack.mockReset();
  mockResearchService.resumeTrack.mockReset();
  TestBed.resetTestingModule();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ResearchComponent', () => {
  // ── Track bucketing ──────────────────────────────────────────────────────

  it('available track appears in availableTracks when prerequisite is met', () => {
    const component = setup();
    const avail = component.availableTracks();
    expect(avail).toHaveLength(1);
    expect(avail[0].def.id).toBe('track_a');
    expect(avail[0].status).toBe('available');
  });

  it('track with unmet prerequisite does NOT appear in availableTracks', () => {
    completedTechsSig.set([]); // prerequisite not met
    const component = setup();
    expect(component.availableTracks()).toHaveLength(0);
  });

  it('running track appears in runningTracks', () => {
    // elapsed = elapsedBeforeStart(0) + (2050 - 2047) = 3 years
    activeResearchSig.set([makeActiveTrack({ isPaused: false, startYear: 2047, elapsedBeforeStart: 0 })]);
    const component = setup();
    const running = component.runningTracks();
    expect(running).toHaveLength(1);
    expect(running[0].status).toBe('running');
    expect(running[0].progressPercent).toBeCloseTo(30);
    expect(running[0].yearsRemaining).toBe(7);
    expect(running[0].completionYear).toBe(2057); // 2050 + 7
  });

  it('paused track appears in pausedTracks', () => {
    // elapsed = elapsedBeforeStart(5) + 0 (paused) = 5 years
    activeResearchSig.set([makeActiveTrack({ isPaused: true, startYear: 2050, elapsedBeforeStart: 5 })]);
    const component = setup();
    const paused = component.pausedTracks();
    expect(paused).toHaveLength(1);
    expect(paused[0].status).toBe('paused');
    expect(paused[0].progressPercent).toBe(50);
    expect(paused[0].completionYear).toBeNull(); // paused → no ETA
  });

  // ── canResume ─────────────────────────────────────────────────────────────

  it('canResume is true when paused and a research slot is available', () => {
    activeResearchSig.set([makeActiveTrack({ isPaused: true })]);
    const component = setup();
    expect(component.pausedTracks()[0].canResume).toBe(true);
  });

  it('canResume is false when paused and no research slot is available', () => {
    activeResearchSig.set([makeActiveTrack({ isPaused: true })]);
    availableResearchSlotsSig.set([]);
    const component = setup();
    expect(component.pausedTracks()[0].canResume).toBe(false);
  });

  // ── Action delegation ─────────────────────────────────────────────────────

  it('start() calls ResearchService.startTrack with trackId and planetId', () => {
    const component = setup('mars');
    component.start('track_a');
    expect(mockResearchService.startTrack).toHaveBeenCalledWith('track_a', 'mars');
  });

  it('pause() calls ResearchService.pauseTrack with trackId', () => {
    const component = setup();
    component.pause('track_a');
    expect(mockResearchService.pauseTrack).toHaveBeenCalledWith('track_a');
  });

  it('resume() calls ResearchService.resumeTrack with trackId', () => {
    const component = setup();
    component.resume('track_a');
    expect(mockResearchService.resumeTrack).toHaveBeenCalledWith('track_a');
  });

  it('removes a completed project from the running list', () => {
    // 10 years elapsed = complete, but we simulate service completing it externally
    activeResearchSig.set([makeActiveTrack({ isPaused: false, startYear: 2040, elapsedBeforeStart: 0 })]);
    const component = setup();
    expect(component.runningTracks()).toHaveLength(1);

    // Simulate service completing the track: remove from active, add to completed.
    activeResearchSig.set([]);
    completedTechsSig.set(['prereq_tech', 'track_a']);
    expect(component.runningTracks()).toHaveLength(0);
  });
});
