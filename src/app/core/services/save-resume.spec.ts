// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { SimulationYearCoordinatorService } from '@app/core/systems/simulation-year-coordinator.service';
import { DataService } from './data.service';
import { GameStateService } from './game-state.service';
import { GameLoopService } from './game-loop.service';
import { SaveService } from './save.service';
import { currentSaveFixture, mercuryOpeningFixture } from './save.spec-fixtures';

describe('save hydration with the real state and loop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.resetTestingModule();
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [
      GameStateService, GameLoopService, SaveService,
      { provide: DataService, useValue: {} },
      { provide: CultureEventService, useValue: { currentAction: () => null, resumeQueueAfterLoad: vi.fn(), closeCurrentEvent: vi.fn() } },
    ] });
    const state = currentSaveFixture();
    state.planetUnlocks['mercury'] = mercuryOpeningFixture(state.gameYear - 1);
    TestBed.inject(GameStateService).hydrate(state);
  });
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it('round-trips serialized state through real hydration, not just a hydrate spy', async () => {
    const state = TestBed.inject(GameStateService);
    const saves = TestBed.inject(SaveService);
    state.updateMercuryResources({ commonOre: 31, rareMetals: 0, polarVolatiles: 0 });
    state.advanceYear();
    expect(await saves.save(3)).toBe(true);
    const expected = state.serialise();
    state.advanceYear();
    state.updateMercuryResources({ commonOre: 100, rareMetals: 0, polarVolatiles: 0 });
    expect(await saves.load(3)).toBe(true);
    expect(state.serialise()).toEqual({ ...expected, isPaused: false, saveTimestamp: expect.any(Number) });
  });

  it('flushes and restores partial-month position before save', async () => {
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    state.hydrate({ ...currentSaveFixture(), isPaused: false, simulationMonthOfYear: 5 });
    loop.start();
    vi.advanceTimersByTime(50);

    expect(await saves.save(3)).toBe(true);
    const saved = JSON.parse(localStorage.getItem('helioscape_save_3') ?? 'null') as {
      simulationMonthOfYear: number;
      simulationMonthProgress: number;
      pendingSimulationMonths: number;
    };
    expect(saved.simulationMonthOfYear).toBe(5);
    expect(saved.simulationMonthProgress).toBeCloseTo(0.3);
    expect(saved.pendingSimulationMonths).toBe(0);

    expect(await saves.load(3)).toBe(true);
    expect(state.simulationMonthOfYear()).toBe(5);
    expect(state.simulationMonthProgress()).toBeCloseTo(0.3);
    expect(state.pendingSimulationMonths()).toBe(0);
    loop.pause();
  });

  it('drains pending month backlog before saving', async () => {
    const state = TestBed.inject(GameStateService);
    const saves = TestBed.inject(SaveService);
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const processedYears: number[] = [];
    coordinator.registerYearProcessor({
      id: 'save-barrier-test',
      order: 10_000,
      processYear: (year) => processedYears.push(year),
    });
    const year = state.gameYear();
    coordinator.activate();
    state.advanceYear();
    state.recordSimulationClock(0, 12);
    expect(await saves.save(3)).toBe(true);

    expect(state.gameYear()).toBe(year + 2);
    expect(state.simulationMonthOfYear()).toBe(0);
    expect(state.pendingSimulationMonths()).toBe(0);
    expect(processedYears).toEqual([year + 1, year + 2]);
    state.hydrate(currentSaveFixture());
    expect(await saves.load(3)).toBe(true);

    expect(state.gameYear()).toBe(year + 2);
    expect(state.simulationMonthOfYear()).toBe(0);
    expect(state.pendingSimulationMonths()).toBe(0);
  });

  it('advances the calendar year only after twelve processed months', () => {
    const state = TestBed.inject(GameStateService);
    const year = state.gameYear();
    state.recordSimulationClock(0.25, 12);

    for (let month = 0; month < 12; month += 1) state.advanceSimulationMonth();

    expect(state.gameYear()).toBe(year + 1);
    expect(state.simulationMonthOfYear()).toBe(0);
    expect(state.pendingSimulationMonths()).toBe(0);
    expect(state.simulationMonthProgress()).toBe(0.25);
  });

  it('ticks after pause, quit-to-title, load and new shell startup', async () => {
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    loop.start();
    loop.pause();
    expect(await saves.save(2)).toBe(true);
    loop.stop(); // GameShellComponent.ngOnDestroy while returning to the title.
    expect(await saves.load(2)).toBe(true);
    loop.start(); // Newly mounted GameShellComponent.
    const year = state.gameYear();
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year + 1);
  });

  it('can re-pause an in-game load and resume through the existing pause-menu handler', async () => {
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    loop.start();
    loop.pause();
    expect(await saves.save(2)).toBe(true);
    expect(await saves.load(2)).toBe(true);
    loop.pause(); // GameShellComponent.handlePauseLoadCompleted.
    const year = state.gameYear();
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year);
    expect(state.isPaused()).toBe(true);
    loop.resume();
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year + 1);
  });

  it('reconciles hydration with document-hidden even without a manual reason', async () => {
    let hidden = true;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    loop.start();
    expect(await saves.save(1)).toBe(true);
    expect(await saves.load(1)).toBe(true);
    expect(state.isPaused()).toBe(true);
    const year = state.gameYear();
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year);
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(state.isPaused()).toBe(false);
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year + 1);
  });

  it('releases manual pause after hydration but retains a phase-choice owner', async () => {
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    loop.start();
    loop.pauseFor('phase-choice');
    loop.pause();
    expect(await saves.save(2)).toBe(true);
    expect(await saves.load(2)).toBe(true);
    expect(state.isPaused()).toBe(true);
    const year = state.gameYear();
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year);
    loop.resumeFor('phase-choice');
    expect(state.isPaused()).toBe(false);
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year + 1);
  });

  it('clears hydrated pause state with no transient pause owners before starting', async () => {
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    expect(await saves.save(1)).toBe(true);
    expect(await saves.load(1)).toBe(true);
    expect(state.isPaused()).toBe(false);
    loop.start();
    const year = state.gameYear();
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year + 1);
  });
});