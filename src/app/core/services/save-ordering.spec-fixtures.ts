import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { GameStateService } from './game-state.service';
import { GameLoopService } from './game-loop.service';
import { SaveService } from './save.service';
import { currentSaveFixture } from './save.spec-fixtures';

export const native = vi.hoisted(() => ({
  appDataDir: vi.fn(), join: vi.fn(), mkdir: vi.fn(), writeTextFile: vi.fn(),
  readTextFile: vi.fn(), exists: vi.fn(), remove: vi.fn(),
}));

export interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (error: Error) => void;
}

export function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<T>((accept, fail) => { resolve = accept; reject = fail; });
  return { promise, resolve, reject };
}

export const backend = new Map<string, string>();
export const pathFor = (slot: number): string => `C:\\saves\\save_slot_${slot}.json`;
export const serialise = vi.fn(currentSaveFixture);
export const hydrate = vi.fn();
export const setCurrentSaveSlot = vi.fn();

export function setupNativeSaves(): SaveService {
  TestBed.resetTestingModule();
  vi.resetAllMocks();
  // Angular reuses modules between files. Rebind our backend on every fixture lifetime.
  vi.doMock('@tauri-apps/api/path', () => ({ appDataDir: native.appDataDir, join: native.join }));
  vi.doMock('@tauri-apps/plugin-fs', () => ({ mkdir: native.mkdir, writeTextFile: native.writeTextFile,
    readTextFile: native.readTextFile, exists: native.exists, remove: native.remove }));
  backend.clear();
  Object.defineProperty(window, '__TAURI_INTERNALS__', { value: {}, configurable: true });
  native.appDataDir.mockResolvedValue('C:\\saves\\');
  native.join.mockImplementation(async (directory: string, file: string) => `${directory}${file}`);
  native.mkdir.mockResolvedValue(undefined);
  native.exists.mockImplementation(async (path: string) => backend.has(path));
  native.readTextFile.mockImplementation(async (path: string) => backend.get(path));
  native.writeTextFile.mockImplementation(async (path: string, text: string) => { backend.set(path, text); });
  native.remove.mockImplementation(async (path: string) => { backend.delete(path); });
  serialise.mockImplementation(currentSaveFixture);
  TestBed.configureTestingModule({ providers: [SaveService,
    { provide: GameStateService, useValue: { serialise, hydrate, setCurrentSaveSlot, currentSaveSlot: () => 2 } },
    { provide: GameLoopService, useValue: { runId: () => null, stop: vi.fn(), resume: vi.fn() } },
    { provide: SimulationCommandBoundaryService, useValue: { synchronize: vi.fn() } },
    { provide: CultureEventService, useValue: { currentAction: () => null, closeCurrentEvent: vi.fn(), resumeQueueAfterLoad: vi.fn() } },
  ] });
  return TestBed.inject(SaveService);
}

export function cleanupNativeSaves(): void {
  TestBed.resetTestingModule();
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__');
  vi.doUnmock('@tauri-apps/api/path');
  vi.doUnmock('@tauri-apps/plugin-fs');
}

export interface HeldOperation extends Deferred<void> {
  readonly started: Promise<void>;
}

export function holdWrite(): HeldOperation {
  const pending = deferred<void>();
  const started = deferred<void>();
  native.writeTextFile.mockImplementationOnce(async (path: string, text: string) => {
    started.resolve();
    await pending.promise;
    backend.set(path, text);
  });
  return { ...pending, started: started.promise };
}

export function holdDelete(): HeldOperation {
  const pending = deferred<void>();
  const started = deferred<void>();
  native.remove.mockImplementationOnce(async (path: string) => {
    started.resolve();
    await pending.promise;
    backend.delete(path);
  });
  return { ...pending, started: started.promise };
}

export function setYear(year: number): void {
  serialise.mockImplementation(() => ({ ...currentSaveFixture(), gameYear: year }));
}

export function savedYear(slot: number): number | undefined {
  const text = backend.get(pathFor(slot));
  return text ? (JSON.parse(text) as { gameYear: number }).gameYear : undefined;
}