import { signal } from '@angular/core';
import { vi } from 'vitest';
import type { GameSpeed } from '@app/core/models';
import type { GameStateService } from './game-state.service';

/** Complete state contract consumed by a real clock, including visibility changes. */
export type GameLoopStateMock = Pick<GameStateService,
  'gameSpeed' | 'gameYear' | 'timelineRevision' | 'timelineOriginYear' | 'isPaused' |
  'simulationMonthOfYear' | 'simulationMonthProgress' | 'pendingSimulationMonths' |
  'setSpeed' | 'setPaused' | 'recordSimulationClock' | 'advanceSimulationMonth'>;

/** Fresh signals and mutation spies for each injector lifetime. */
export function makeGameLoopStateMock() {
  const speed = signal<GameSpeed>(1);
  const year = signal(2033);
  const revision = signal(0);
  const originYear = signal(2033);
  const paused = signal(false);
  const monthOfYear = signal(0);
  const monthProgress = signal(0);
  const pendingMonths = signal(0);
  const state = {
    gameSpeed: speed.asReadonly(),
    gameYear: year.asReadonly(),
    timelineRevision: revision.asReadonly(),
    timelineOriginYear: originYear.asReadonly(),
    isPaused: paused.asReadonly(),
    simulationMonthOfYear: monthOfYear.asReadonly(),
    simulationMonthProgress: monthProgress.asReadonly(),
    pendingSimulationMonths: pendingMonths.asReadonly(),
    setSpeed: vi.fn((value: GameSpeed): void => speed.set(value)),
    setPaused: vi.fn((value: boolean): void => paused.set(value)),
    recordSimulationClock: vi.fn((progress: number, pending: number): void => {
      monthProgress.set(progress);
      pendingMonths.set(pending);
    }),
    advanceSimulationMonth: vi.fn((): void => {
      if (pendingMonths() <= 0) return;
      pendingMonths.update((pending) => Math.max(0, pending - 1));
      if (monthOfYear() === 11) {
        monthOfYear.set(0);
        year.update((value) => value + 1);
      } else {
        monthOfYear.update((value) => value + 1);
      }
    }),
  } satisfies GameLoopStateMock;
  return { state, speed, paused, monthProgress, pendingMonths };
}