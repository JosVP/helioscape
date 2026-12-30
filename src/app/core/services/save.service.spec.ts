// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import type { SerializedGameState } from '@app/core/models';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameStateService } from './game-state.service';
import { SaveService } from './save.service';
import { GameLoopService } from './game-loop.service';
import { currentSaveFixture } from './save.spec-fixtures';

describe('SaveService load coordination', () => {
  const hydrate = vi.fn();
  const setPaused = vi.fn();
  const setCurrentSaveSlot = vi.fn();
  const resumeQueueAfterLoad = vi.fn();
  const closeCurrentEvent = vi.fn();
  const resume = vi.fn();
  const flushClock = vi.fn();
  const currentSave = {
    ...currentSaveFixture(), gameSpeed: 25,
    europaImpactMission: { moonId: 'europa', status: 'in_transit', destinationPlanetId: 'venus',
      departureYear: 2035, arrivalYear: 2045 },
    jovianExportNetworks: {
      ...currentSaveFixture().jovianExportNetworks,
      ganymede: { source: 'ganymede', destination: 'mars', activationYear: 2037,
        extractionRate: 2, deliveredWater: 6, deliveryProgress: 0.5 },
      callisto: { source: 'callisto', destination: 'venus', activationYear: 2038,
        extractionRate: 1, deliveredWater: 2, deliveryProgress: 0.25 },
    },
    venusNitrogenExportActivationYear: 2039,
  } satisfies SerializedGameState;

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        SaveService,
        { provide: GameLoopService, useValue: { runId: () => null, stop: vi.fn(), resume, flushClock } },
        { provide: SimulationCommandBoundaryService, useValue: { synchronize: vi.fn() } },
        {
          provide: GameStateService,
          useValue: { hydrate, setPaused, setCurrentSaveSlot },
        },
        {
          provide: CultureEventService,
          useValue: { resumeQueueAfterLoad, closeCurrentEvent,
            currentAction: () => ({ occurrenceId: 'ce_test', timelineRevision: 0 }) },
        },
      ],
    });
  });

  it('sets the active slot and resumes culture events after hydration', async () => {
    localStorage.setItem('helioscape_save_2', JSON.stringify(currentSave));

    const loaded = await TestBed.inject(SaveService).load(2);

    expect(loaded).toBe(true);
    expect(hydrate).toHaveBeenCalledWith(currentSave);
    expect(setPaused).not.toHaveBeenCalled();
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(2);
    expect(resumeQueueAfterLoad).toHaveBeenCalledOnce();
    expect(resume).toHaveBeenCalledOnce();
    expect(closeCurrentEvent.mock.invocationCallOrder[0]).toBeLessThan(hydrate.mock.invocationCallOrder[0]);
  });

  it('rejects a stale or malformed save without altering runtime state', async () => {
    localStorage.setItem('helioscape_save_2', JSON.stringify({ gameYear: 2040 }));

    const loaded = await TestBed.inject(SaveService).load(2);

    expect(loaded).toBe(false);
    expect(hydrate).not.toHaveBeenCalled();
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
    expect(resumeQueueAfterLoad).not.toHaveBeenCalled();
    expect(closeCurrentEvent).not.toHaveBeenCalled();
  });

  it('rejects slots outside the supported autosave and manual range', async () => {
    const service = TestBed.inject(SaveService);

    await expect(service.load(4)).resolves.toBe(false);
    await expect(service.save(-1)).resolves.toBe(false);
    await expect(service.delete(10)).resolves.toBe(false);
  });
});
