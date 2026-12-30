// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { GameStateService } from './game-state.service';
import { GameLoopService } from './game-loop.service';
import { SaveService } from './save.service';
import { currentSaveFixture } from './save.spec-fixtures';

describe('browser save persistence failures', () => {
  const serialise = vi.fn(currentSaveFixture);
  const setCurrentSaveSlot = vi.fn();
  const hydrate = vi.fn();
  const resume = vi.fn();
  const flushClock = vi.fn();

  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    vi.clearAllMocks();
    serialise.mockImplementation(currentSaveFixture);
    TestBed.configureTestingModule({ providers: [
      SaveService,
      { provide: GameStateService, useValue: { serialise, setCurrentSaveSlot, hydrate,
        setPaused: vi.fn(), currentSaveSlot: () => 2 } },
      { provide: GameLoopService, useValue: { runId: () => null, stop: vi.fn(), resume, flushClock } },
      { provide: SimulationCommandBoundaryService, useValue: { synchronize: vi.fn() } },
      { provide: CultureEventService, useValue: { currentAction: () => null, resumeQueueAfterLoad: vi.fn(), closeCurrentEvent: vi.fn() } },
    ] });
  });
  afterEach(() => vi.restoreAllMocks());

  it('round-trips persisted state and commits the active slot only after storage succeeds', async () => {
    const service = TestBed.inject(SaveService);
    expect(await service.save(3)).toBe(true);
    const stored = JSON.parse(localStorage.getItem('helioscape_save_3') ?? 'null');
    expect(stored.currentSaveSlot).toBe(3);
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(3);
    expect(await service.load(3)).toBe(true);
    expect(hydrate).toHaveBeenCalledWith(stored);
    expect(resume).toHaveBeenCalledOnce();
  });

  it('does not change the active slot or claim success after a quota failure', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    const service = TestBed.inject(SaveService);
    expect(await service.save(3)).toBe(false);
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
    expect(service.error()).toContain('cannot save');
    expect(service.autosaveCompleted()).toBe(0);
  });

  it('catches serialization errors rather than rejecting the UI promise', async () => {
    serialise.mockImplementation(() => { throw new Error('serialization failed'); });
    const service = TestBed.inject(SaveService);
    await expect(service.save(1)).resolves.toBe(false);
    expect(service.error()).toContain('cannot save');
  });

  it('retains invalid saves as visible and deletable, but not continuable', async () => {
    localStorage.setItem('helioscape_save_1', '{broken JSON');
    const service = TestBed.inject(SaveService);
    expect(await service.getSlotInfo(1)).toEqual({ exists: true, isAutosave: false, error: 'invalid' });
    expect(await service.hasSave()).toBe(false);
    expect(await service.delete(1)).toBe(true);
    expect(localStorage.getItem('helioscape_save_1')).toBeNull();
  });

  it('rejects nested corruption without partially hydrating the running campaign', async () => {
    localStorage.setItem('helioscape_save_2', JSON.stringify({ ...currentSaveFixture(), colonization: null }));
    const service = TestBed.inject(SaveService);
    expect(await service.load(2)).toBe(false);
    expect(hydrate).not.toHaveBeenCalled();
    expect(resume).not.toHaveBeenCalled();
    expect(service.error()).toContain('does not match');
  });

  it('distinguishes blocked storage from empty slots', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    expect(await TestBed.inject(SaveService).getSlotInfo(1)).toEqual({
      exists: false, isAutosave: false, error: 'unavailable',
    });
  });

  it('preserves the manual destination through autosave and load', async () => {
    const service = TestBed.inject(SaveService);
    expect(await service.autosave()).toBe(true);
    expect(service.autosaveCompleted()).toBe(1);
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
    expect(await service.load(0)).toBe(true);
    expect(setCurrentSaveSlot).toHaveBeenCalledWith(2);
  });
});