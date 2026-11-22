// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GameStateService } from '@app/core/services/game-state.service';
import { DebugService } from '@app/core/services/debug.service';
import { SaveService } from '@app/core/services/save.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { DataService } from '@app/core/services/data.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BioPhaseService } from './bio-phase.service';
import { CultureEventService } from './culture-event.service';
import { ColonizationService } from './colonization.service';
import { DebugResourceService } from './debug-resource.service';
import { DysonService } from './dyson.service';
import { DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT, GameStartupService } from './game-startup.service';
import { KardashevService } from './kardashev.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryUpgradeService } from './mercury-upgrade.service';
import { NotificationService } from './notification.service';
import { PlanetUnlockService } from './planet-unlock.service';
import { ResearchArcService } from './research-arc.service';
import { ResearchService } from './research.service';
import { TerraformingService } from './terraforming.service';

describe('GameStartupService', () => {
  const unlocks = signal<Record<string, object>>({});
  const reset = vi.fn();
  const setCurrentSaveSlot = vi.fn();
  const initNewGame = vi.fn();
  const save = vi.fn(() => Promise.resolve(true));
  const invalidateTimeline = vi.fn();
  const resume = vi.fn();
  const disableMercurySetup = signal(false);
  const updateMercuryResources = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    save.mockResolvedValue(true);
    unlocks.set({});
    disableMercurySetup.set(false);
    TestBed.resetTestingModule();
    const inertSystemProviders = [
      ColonizationService, CultureEventService, DebugResourceService, DysonService, KardashevService,
      MercuryBuildService, MercuryUpgradeService, NotificationService, PlanetUnlockService,
      ResearchArcService, ResearchService, TerraformingService,
    ].map((provide) => ({ provide, useValue: {} }));
    TestBed.configureTestingModule({
      providers: [
        GameStartupService,
        ...inertSystemProviders,
        {
          provide: GameStateService,
          useValue: {
            planetUnlocks: unlocks.asReadonly(),
            reset,
            setCurrentSaveSlot,
            updateMercuryResources,
          },
        },
        {
          provide: DebugService,
          useValue: { disableMercurySetup: disableMercurySetup.asReadonly() },
        },
        { provide: BioPhaseService, useValue: { initNewGame } },
        { provide: SaveService, useValue: { save, invalidateTimeline } },
        { provide: GameLoopService, useValue: { resume } },
      ],
    });
  });
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it('starts a setup-bypassed campaign with 500 of every Mercury resource', async () => {
    disableMercurySetup.set(true);

    await TestBed.inject(GameStartupService).enterGame('1');

    expect(updateMercuryResources).toHaveBeenCalledWith({
      commonOre: DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT,
      rareMetals: DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT,
      polarVolatiles: DEBUG_MERCURY_SETUP_RESOURCE_AMOUNT,
    });
  });

  it('creates and saves a fresh campaign in the requested slot', async () => {
    await TestBed.inject(GameStartupService).enterGame('2');

    expect(invalidateTimeline).toHaveBeenCalledOnce();
    expect(invalidateTimeline.mock.invocationCallOrder[0]).toBeLessThan(reset.mock.invocationCallOrder[0]);
    expect(reset).toHaveBeenCalledOnce();
    expect(initNewGame).toHaveBeenCalledOnce();
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(2);
    expect(save).toHaveBeenCalledWith(2);
  });

  it('preserves already-hydrated state when no new-game slot is requested', async () => {
    unlocks.set({ earth: {} });

    await TestBed.inject(GameStartupService).enterGame(null);

    expect(invalidateTimeline).not.toHaveBeenCalled();
    expect(reset).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('returns failed initial-save status instead of claiming durable startup', async () => {
    save.mockResolvedValue(false);
    expect(await TestBed.inject(GameStartupService).enterGame('3')).toBe(false);
    expect(save).toHaveBeenCalledWith(3);
  });

  it('releases only the loop manual pause after resetting a fresh campaign', async () => {
    await TestBed.inject(GameStartupService).enterGame('2');
    expect(resume).toHaveBeenCalledOnce();
    expect(reset.mock.invocationCallOrder[0]).toBeLessThan(resume.mock.invocationCallOrder[0]);
    expect(resume.mock.invocationCallOrder[0]).toBeLessThan(save.mock.invocationCallOrder[0]);
  });

  it.each([false, true])('new game after quit clears manual pause and preserves hidden=%s', async (hidden) => {
    vi.useFakeTimers();
    let documentHidden = hidden;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => documentHidden);
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: { getAllPlanets: () => [], getAllColonizationPlanets: () => [],
        getColonizationShared: () => ({ developmentStages: [] }) } },
    ] });
    TestBed.overrideProvider(GameStateService, { useFactory: () => new GameStateService() });
    TestBed.overrideProvider(GameLoopService, { useFactory: () => new GameLoopService() });
    const state = TestBed.inject(GameStateService);
    state.hydrate(currentSaveFixture());
    const loop = TestBed.inject(GameLoopService);
    loop.start();
    loop.pause();
    loop.stop();
    expect(await TestBed.inject(GameStartupService).enterGame('1')).toBe(true);
    expect(state.isPaused()).toBe(hidden);
    loop.start();
    const year = state.gameYear();
    if (hidden) {
      vi.advanceTimersByTime(loop.tickMs());
      expect(state.gameYear()).toBe(year);
      documentHidden = false;
      document.dispatchEvent(new Event('visibilitychange'));
      expect(state.isPaused()).toBe(false);
    }
    vi.advanceTimersByTime(loop.tickMs());
    expect(state.gameYear()).toBe(year + 1);
  });
});
