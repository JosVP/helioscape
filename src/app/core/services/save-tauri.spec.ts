// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { GameStateService } from './game-state.service';
import { GameLoopService } from './game-loop.service';
import { SaveService } from './save.service';
import { currentSaveFixture } from './save.spec-fixtures';

const native = vi.hoisted(() => ({
  appDataDir: vi.fn(), join: vi.fn(), mkdir: vi.fn(), writeTextFile: vi.fn(),
  readTextFile: vi.fn(), exists: vi.fn(), remove: vi.fn(),
}));
vi.mock('@tauri-apps/api/path', () => ({ appDataDir: native.appDataDir, join: native.join }));
vi.mock('@tauri-apps/plugin-fs', () => ({ mkdir: native.mkdir, writeTextFile: native.writeTextFile,
  readTextFile: native.readTextFile, exists: native.exists, remove: native.remove }));

interface DeferredWrite {
  started: Promise<void>;
  finish: () => void;
  fail: (error: Error) => void;
}

function deferNativeWrite(): DeferredWrite {
  let finish: () => void = vi.fn();
  let fail: (error: Error) => void = vi.fn();
  const pending = new Promise<void>((resolve, reject) => { finish = resolve; fail = reject; });
  const started = new Promise<void>((resolve) => {
    native.writeTextFile.mockImplementationOnce(() => { resolve(); return pending; });
  });
  return { started, finish, fail };
}

describe('Tauri save backend', () => {
  const setCurrentSaveSlot = vi.fn();
  const hydrate = vi.fn();
  const flushClock = vi.fn();
  const directory = 'C:\\Users\\player\\AppData\\Roaming\\helioscape\\';

  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.resetAllMocks();
    Object.defineProperty(window, '__TAURI_INTERNALS__', { value: {}, configurable: true });
    native.appDataDir.mockResolvedValue(directory);
    native.join.mockImplementation(async (dir: string, file: string) => `${dir}${file}`);
    native.exists.mockResolvedValue(true);
    native.readTextFile.mockResolvedValue(JSON.stringify(currentSaveFixture()));
    TestBed.configureTestingModule({ providers: [
      SaveService,
      { provide: GameStateService, useValue: { serialise: currentSaveFixture,
        currentSaveSlot: () => 2, setCurrentSaveSlot, hydrate, setPaused: vi.fn() } },
      { provide: GameLoopService, useValue: { runId: () => null, stop: vi.fn(), resume: vi.fn(), flushClock } },
      { provide: SimulationCommandBoundaryService, useValue: { synchronize: vi.fn() } },
      { provide: CultureEventService, useValue: { currentAction: () => null, resumeQueueAfterLoad: vi.fn(), closeCurrentEvent: vi.fn() } },
    ] });
  });
  afterEach(() => { Reflect.deleteProperty(window, '__TAURI_INTERNALS__'); });

  it('uses the native backend without requiring the optional __TAURI__ global', async () => {
    const service = TestBed.inject(SaveService);
    expect(await service.save(1)).toBe(true);
    expect(native.mkdir).toHaveBeenCalledWith(directory, { recursive: true });
    expect(native.join).toHaveBeenCalledWith(directory, 'save_slot_1.json');
    expect(native.writeTextFile).toHaveBeenCalledWith(`${directory}save_slot_1.json`, expect.any(String));
    expect(await service.load(1)).toBe(true);
    expect(hydrate).toHaveBeenCalledWith(currentSaveFixture());
    expect(await service.delete(1)).toBe(true);
    expect(native.remove).toHaveBeenCalledWith(`${directory}save_slot_1.json`);
  });

  it('does not cache a failed app-data path as a relative save path', async () => {
    native.appDataDir.mockRejectedValueOnce(new Error('path API unavailable'));
    const service = TestBed.inject(SaveService);
    expect(await service.save(1)).toBe(false);
    expect(native.writeTextFile).not.toHaveBeenCalled();
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
    expect(await service.save(1)).toBe(true);
    expect(native.writeTextFile).toHaveBeenCalledWith(`${directory}save_slot_1.json`, expect.any(String));
  });

  it('surfaces missing fs permissions without silently switching storage backends', async () => {
    native.mkdir.mockRejectedValue(new Error('fs.mkdir not allowed'));
    const service = TestBed.inject(SaveService);
    expect(await service.save(1)).toBe(false);
    expect(service.error()).toContain('cannot save');
    expect(native.writeTextFile).not.toHaveBeenCalled();
    expect(setCurrentSaveSlot).not.toHaveBeenCalled();
  });

  async function replaceTimeline(service: SaveService, replacement: 'load' | 'new-game'): Promise<void> {
    if (replacement === 'load') {
      expect(await service.load(2)).toBe(true);
    } else {
      // Fresh-game startup invalidates before reset and selecting its initial slot.
      service.invalidateTimeline();
      TestBed.inject(GameStateService).setCurrentSaveSlot(2);
    }
    expect(service.timelineRevision()).toBe(1);
  }

  it.each(['load', 'new-game'] as const)(
    'does not switch the active slot when an old manual write finishes after %s', async (replacement) => {
      const service = TestBed.inject(SaveService);
      const write = deferNativeWrite();
      const saving = service.save(1);
      await write.started;
      expect(setCurrentSaveSlot).not.toHaveBeenCalled();
      await replaceTimeline(service, replacement);
      write.finish();
      await expect(saving).resolves.toBe(true);
      expect(setCurrentSaveSlot).toHaveBeenCalledExactlyOnceWith(2);
      expect(service.error()).toBeNull();
      expect(service.autosaveCompleted()).toBe(0);
    },
  );

  it.each(['load', 'new-game'] as const)(
    'does not report old autosave completion after %s', async (replacement) => {
      const service = TestBed.inject(SaveService);
      expect(await service.autosave()).toBe(true);
      const write = deferNativeWrite();
      const saving = service.autosave();
      await write.started;
      await replaceTimeline(service, replacement);
      native.readTextFile.mockResolvedValueOnce('{}');
      expect(await service.load(3)).toBe(false);
      const currentError = service.error();
      expect(currentError).toContain('cannot load');
      write.finish();
      await expect(saving).resolves.toBe(true);
      expect(service.autosaveCompleted()).toBe(1);
      expect(service.error()).toBe(currentError);
      expect(setCurrentSaveSlot).toHaveBeenCalledExactlyOnceWith(2);
    },
  );

  it.each(['load', 'new-game'] as const)(
    'returns old write failure without overwriting current feedback after %s', async (replacement) => {
      const service = TestBed.inject(SaveService);
      const write = deferNativeWrite();
      const saving = service.save(1);
      await write.started;
      await replaceTimeline(service, replacement);
      native.readTextFile.mockResolvedValueOnce('{}');
      expect(await service.load(3)).toBe(false);
      const currentError = service.error();
      expect(currentError).toContain('cannot load');
      write.fail(new Error('late native write failure'));
      await expect(saving).resolves.toBe(false);
      expect(service.error()).toBe(currentError);
      expect(service.autosaveCompleted()).toBe(0);
      expect(setCurrentSaveSlot).toHaveBeenCalledExactlyOnceWith(2);
    },
  );
});