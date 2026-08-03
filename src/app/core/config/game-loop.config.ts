import type { GameSpeed } from '@app/core/models';

/** Real milliseconds represented by one game year at 1x speed. */
export const GAME_YEAR_DURATION_MS = 2_000;

export function gameTickDurationMs(speed: GameSpeed): number {
  return GAME_YEAR_DURATION_MS / speed;
}
