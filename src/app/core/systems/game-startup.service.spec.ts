import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GameStateService } from '@app/core/services/game-state.service';
import { DebugService } from '@app/core/services/debug.service';
import { SaveService } from '@app/core/services/save.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  const save = vi.fn(() => Promise.resolve());
  const disableMercurySetup = signal(false);
  const updateMercuryResources = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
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
        { provide: SaveService, useValue: { save } },
      ],
    });
  });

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

    expect(reset).toHaveBeenCalledOnce();
    expect(initNewGame).toHaveBeenCalledOnce();
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(2);
    expect(save).toHaveBeenCalledWith(2);
  });

  it('preserves already-hydrated state when no new-game slot is requested', async () => {
    unlocks.set({ earth: {} });

    await TestBed.inject(GameStartupService).enterGame(null);

    expect(reset).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
