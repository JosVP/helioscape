import { effect, untracked } from '@angular/core';
import type { DebugService } from '../services/debug.service';
import type { GameStateService } from '../services/game-state.service';

const EUROPA_WINDOW_DELAY_YEARS = 3;

export function connectVenusCultureWindow(state: GameStateService, debug: DebugService,
  queue: (eventId: string, priority: boolean) => void): void {
  effect(() => {
    const year = state.gameYear();
    const driver = state.mercuryBuildings().find(building => building.buildingId === 'mass_driver' && building.status === 'operational');
    const unlocked = state.planetUnlocks()['venus']?.status === 'unlocked';
    const decision = state.terraforming()['venus']?.venusOpeningDecision;
    const commissioned = driver?.commissionedYear ?? (debug.mercuryBaseAvailable() ? year - EUROPA_WINDOW_DELAY_YEARS : undefined);
    if (commissioned === undefined || !unlocked || decision !== null && decision !== undefined
      || year < commissioned + EUROPA_WINDOW_DELAY_YEARS) return;
    untracked(() => queue('ce_venus_launch_window', true));
  });
}