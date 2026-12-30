// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@angular/core';
import type { PlanetTransitEvent } from '@app/core/models';
import planetsJson from '../../../../public/data/planets.json';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SaveService } from '@app/core/services/save.service';
import { SettingsService } from '@app/core/services/settings.service';
import { currentSaveFixture, mercuryOpeningFixture } from '@app/core/services/save.spec-fixtures';
import { CultureEventService } from './culture-event.service';
import { GameSessionService } from './game-session.service';
import { GameStartupService } from './game-startup.service';
import { PlanetUnlockService } from './planet-unlock.service';
import { flushSession, setupSession } from './game-session.spec-fixtures';

describe('session startup and persistence feedback', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.useRealTimers(); localStorage.clear(); });

  it('renders the opening with an unsaved warning without starting the clock', async () => {
    const context = setupSession();
    context.enterGame.mockResolvedValue(false);
    await context.session.enter('3');
    expect(context.session.ready()).toBe(true);
    expect(context.session.error()).toContain('without a saved timeline');
    await flushSession();
    expect(context.start).not.toHaveBeenCalled();
    await context.session.retry();
    expect(context.save).toHaveBeenCalledWith(3);
    expect(context.session.error()).toBeNull();
    expect(context.enterGame).toHaveBeenCalledOnce(); // Retry saves, never resets the new campaign.
    context.launched.set(true);
    await flushSession();
    expect(context.start).toHaveBeenCalledOnce();
  });

  it('retains the warning when retry also fails or rejects', async () => {
    const context = setupSession();
    context.enterGame.mockResolvedValue(false);
    await context.session.enter('3');
    context.save.mockResolvedValue(false);
    await context.session.retry();
    expect(context.session.error()).toContain('cannot save');
    context.save.mockRejectedValue(new Error('storage'));
    await context.session.retry();
    expect(context.session.error()).toContain('cannot save');
    expect(context.session.busy()).toBe(false);
  });

  it('does not render gameplay or run the clock after a partial startup exception', async () => {
    const context = setupSession();
    context.enterGame.mockRejectedValueOnce(new Error('initialization'));
    await context.session.enter('2');
    expect(context.session.ready()).toBe(false);
    expect(context.session.error()).toContain('cannot begin');
    expect(context.start).not.toHaveBeenCalled();
    context.year.set(2100);
    await flushSession();
    expect(context.autosave).not.toHaveBeenCalled();
    await context.session.retry();
    expect(context.enterGame).toHaveBeenLastCalledWith('2');
    expect(context.session.ready()).toBe(true);
    expect(context.start).not.toHaveBeenCalled();
  });

  it('blocks duplicate startup while awaiting the initial save', async () => {
    const context = setupSession();
    let finish: ((saved: boolean) => void) | undefined;
    context.enterGame.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const pending = context.session.enter('1');
    await context.session.enter('2');
    expect(context.enterGame).toHaveBeenCalledOnce();
    expect(context.session.ready()).toBe(false);
    finish?.(false);
    await pending;
    expect(context.session.error()).toContain('without a saved timeline');
  });

  it('cannot start the singleton loop when startup resolves after shell destruction', async () => {
    const context = setupSession();
    let finish: ((saved: boolean) => void) | undefined;
    context.enterGame.mockImplementation(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const pending = context.session.enter('1');
    TestBed.resetTestingModule();
    finish?.(true);
    await pending;
    expect(context.start).not.toHaveBeenCalled();
    expect(context.stop).toHaveBeenCalledOnce();
  });

  it('keeps time stopped before launch and restores the right clock on either save', async () => {
    vi.useFakeTimers();
    const planets = planetsJson;
    TestBed.configureTestingModule({ providers: [
      GameSessionService,
      { provide: GameStartupService, useValue: { enterGame: async () => true } },
      { provide: CultureEventService, useValue: { currentAction: () => null, resumeQueueAfterLoad: vi.fn() } },
      { provide: SettingsService, useValue: { autosaveIntervalYears: signal(0) } },
      { provide: DataService, useValue: {
        getAllPlanets: () => planets, getPlanet: (id: string) => planets.find(planet => planet.id === id),
        getCultureEvent: () => undefined,
      } },
    ] });
    const state = TestBed.inject(GameStateService);
    const loop = TestBed.inject(GameLoopService);
    const saves = TestBed.inject(SaveService);
    const opening = currentSaveFixture();
    opening.planetUnlocks['mercury'] = mercuryOpeningFixture();
    state.hydrate(opening);
    const staleRevision = state.timelineRevision();
    expect(await saves.save(1)).toBe(true);
    expect(await saves.load(1)).toBe(true);

    const launch = TestBed.inject(PlanetUnlockService);
    const session = TestBed.inject(GameSessionService);
    const events: PlanetTransitEvent[] = [];
    const subscription = TestBed.inject(EventBusService).planetTransitStarted$.subscribe(event => {
      expect(state.mercuryMissionLaunched()).toBe(true);
      events.push(event);
      expect(launch.confirmMercuryLaunch(state.timelineRevision())).toBe(false);
    });
    try {
      await session.enter(null);
      TestBed.tick();
      vi.advanceTimersByTime(loop.tickMs() * 2);
      expect(loop.runId()).toBeNull();
      expect(state.simulationMonthOfYear()).toBe(0);
      expect(state.gameYear()).toBe(opening.gameYear);
      expect(launch.confirmMercuryLaunch(staleRevision)).toBe(false);
      expect(launch.confirmMercuryLaunch(state.timelineRevision())).toBe(true);
      expect(events).toEqual([{
        planetId: 'mercury', missionId: opening.planetUnlocks['mercury'].missionId,
        departureYear: opening.gameYear, arrivalYear: opening.gameYear + 4,
      }]);
      expect(state.activeResearch()).toEqual([]);
      expect(state.completedTechs()).toEqual([]);
      TestBed.tick();
      vi.advanceTimersByTime(loop.tickMs() + 50);
      expect(state.gameYear()).toBe(opening.gameYear + 1);
      expect(await saves.save(2)).toBe(true);
      const progress = state.simulationMonthProgress();
      expect(progress).toBeGreaterThan(0);

      expect(await saves.load(1)).toBe(true);
      TestBed.tick();
      vi.advanceTimersByTime(loop.tickMs() * 2);
      expect(loop.runId()).toBeNull();
      expect(state.gameYear()).toBe(opening.gameYear);
      expect(state.simulationMonthProgress()).toBe(0);
      expect(state.mercuryMissionLaunched()).toBe(false);

      loop.pauseFor('phase-choice');
      expect(await saves.load(2)).toBe(true);
      TestBed.tick();
      expect(state.mercuryMissionLaunched()).toBe(true);
      expect(state.simulationMonthProgress()).toBeCloseTo(progress);
      vi.advanceTimersByTime(loop.tickMs());
      expect(state.gameYear()).toBe(opening.gameYear + 1);
      loop.resumeFor('phase-choice');
      vi.advanceTimersByTime(loop.tickMs());
      expect(state.gameYear()).toBe(opening.gameYear + 2);
      expect(events).toHaveLength(1);
    } finally {
      subscription.unsubscribe();
    }
  });
});