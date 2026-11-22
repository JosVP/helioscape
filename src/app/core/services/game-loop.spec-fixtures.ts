import { signal } from '@angular/core';
import { vi } from 'vitest';
import type { GameSpeed } from '@app/core/models';
import type { GameStateService } from './game-state.service';

/** Complete state contract consumed by a real clock, including visibility changes. */
export type GameLoopStateMock = Pick<GameStateService,
  'gameSpeed' | 'isPaused' | 'setSpeed' | 'setPaused' | 'advanceYear'>;

/** Fresh signals and mutation spies for each injector lifetime. */
export function makeGameLoopStateMock() {
  const speed = signal<GameSpeed>(1);
  const paused = signal(false);
  const state = {
    gameSpeed: speed.asReadonly(),
    isPaused: paused.asReadonly(),
    setSpeed: vi.fn((value: GameSpeed): void => speed.set(value)),
    setPaused: vi.fn((value: boolean): void => paused.set(value)),
    advanceYear: vi.fn<() => void>(),
  } satisfies GameLoopStateMock;
  return { state, speed, paused };
}