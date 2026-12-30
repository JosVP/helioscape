import { signal } from '@angular/core';
import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { Mock } from 'vitest';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SaveService } from '@app/core/services/save.service';
import { SettingsService } from '@app/core/services/settings.service';
import { GameSessionService } from './game-session.service';
import { GameStartupService } from './game-startup.service';

interface SessionTestContext {
  session: GameSessionService;
  year: WritableSignal<number>;
  interval: WritableSignal<number>;
  revision: WritableSignal<number>;
  launched: WritableSignal<boolean>;
  enterGame: Mock<(slot: string | null) => Promise<boolean>>;
  autosave: Mock<() => Promise<boolean>>;
  save: Mock<(slot: number) => Promise<boolean>>;
  start: Mock;
  stop: Mock;
}

export function setupSession(): SessionTestContext {
  const year = signal(2040);
  const interval = signal(10);
  const revision = signal(0);
  const launched = signal(false);
  const enterGame = vi.fn<(_: string | null) => Promise<boolean>>().mockResolvedValue(true);
  const autosave = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
  const save = vi.fn<(_: number) => Promise<boolean>>().mockResolvedValue(true);
  const runId = signal<number | null>(null);
  const start = vi.fn(() => runId.set(1));
  const stop = vi.fn(() => runId.set(null));
  TestBed.configureTestingModule({ providers: [
    GameSessionService,
    { provide: GameLoopService, useValue: { runId, start, stop } },
    { provide: GameStateService, useValue: {
      gameYear: year, currentSaveSlot: () => 3, mercuryMissionLaunched: launched, timelineRevision: revision,
    } },
    { provide: SettingsService, useValue: { autosaveIntervalYears: interval } },
    { provide: SaveService, useValue: { timelineRevision: revision, autosave, save } },
    { provide: GameStartupService, useValue: { enterGame } },
  ] });
  return { session: TestBed.inject(GameSessionService), year, interval, revision, launched,
    enterGame, autosave, save, start, stop };
}

export async function flushSession(): Promise<void> {
  TestBed.flushEffects();
  for (let index = 0; index < 8; index++) await Promise.resolve();
  TestBed.flushEffects();
}