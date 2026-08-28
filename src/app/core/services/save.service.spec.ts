// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SerializedGameState } from '@app/core/models';
import { GameStateService } from './game-state.service';
import { SaveService } from './save.service';

describe('SaveService load coordination', () => {
  const hydrate = vi.fn();
  const setPaused = vi.fn();
  const setCurrentSaveSlot = vi.fn();
  const resumeQueueAfterLoad = vi.fn();
  const currentSave = {
    saveTimestamp: 1, gameYear: 2040, gameSpeed: 1, isPaused: true, isFirstPlaythrough: true,
    planets: {}, completedTechs: [], completedResearchYears: {}, activeResearch: [], arcLog: {},
    pendingFork: null, planetUnlocks: {}, mercuryResources: {}, mercuryBuildings: [],
    mercuryBuildQueue: [], mercuryComponentDeliveries: [],
    europaImpactMission: {
      moonId: 'europa', status: 'native', destinationPlanetId: null,
      departureYear: null, arrivalYear: null,
    },
    jovianExportNetworks: {
      ganymede: { source: 'ganymede', destination: null, activationYear: null,
        extractionRate: 0, deliveredWater: 0, deliveryProgress: 0 },
      callisto: { source: 'callisto', destination: null, activationYear: null,
        extractionRate: 0, deliveredWater: 0, deliveryProgress: 0 },
    },
    venusNitrogenExportActivationYear: null,
    dysonPanelCount: 0, dysonPanelsAwaitingLaunch: 0, dysonPanelTier: 'basic',
    dysonCoveragePercent: 0, dysonEnergyWatts: 0, kardashevLevel: 0, completedMilestones: [],
    naturalistCount: 0, architectCount: 0, colonistBonuses: {}, earthFlags: {},
    cultureEventQueue: [], cultureEventHistory: [], bioPhases: {}, bioComposer: {}, europaState: {},
    terraforming: {}, colonization: {}, currentSaveSlot: 2, mercurySelectedZone: null,
    mercurySelectedDestination: null, mercuryMiners: {}, mercurySlotStates: {},
    resourceReservations: {}, mercuryPurchasedUpgrades: [], mercuryOverdriveTier: 0,
    mercuryStartingBuildStep: 0, mercuryStartingBuildComplete: false,
  } as unknown as SerializedGameState;

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        SaveService,
        {
          provide: GameStateService,
          useValue: { hydrate, setPaused, setCurrentSaveSlot },
        },
        {
          provide: CultureEventService,
          useValue: { resumeQueueAfterLoad },
        },
      ],
    });
  });

  it('sets the active slot and resumes culture events after hydration', async () => {
    localStorage.setItem('helioscape_save_2', JSON.stringify(currentSave));

    const loaded = await TestBed.inject(SaveService).load(2);

    expect(loaded).toBe(true);
    expect(hydrate).toHaveBeenCalledWith(currentSave);
    expect(setPaused).toHaveBeenCalledWith(false);
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(2);
    expect(resumeQueueAfterLoad).toHaveBeenCalledOnce();
  });

  it('rejects a stale or malformed save without altering runtime state', async () => {
    localStorage.setItem('helioscape_save_2', JSON.stringify({ gameYear: 2040 }));

    const loaded = await TestBed.inject(SaveService).load(2);

    expect(loaded).toBe(false);
    expect(hydrate).not.toHaveBeenCalled();
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
    expect(resumeQueueAfterLoad).not.toHaveBeenCalled();
  });

  it('rejects slots outside the supported autosave and manual range', async () => {
    const service = TestBed.inject(SaveService);

    await expect(service.load(4)).resolves.toBe(false);
    await expect(service.save(-1)).resolves.toBe(false);
    await expect(service.delete(10)).resolves.toBe(false);
  });
});
