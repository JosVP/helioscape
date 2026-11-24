import { Injectable, inject } from '@angular/core';
import type { PlanetUnlockState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';

@Injectable({ providedIn: 'root' })
export class InnerWorldUnlockService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  process(
    unlocks: Readonly<Record<string, PlanetUnlockState>>,
    gateSatisfied: boolean,
    year: number,
    suppressUnlockEvent = false,
  ): boolean {
    if (!gateSatisfied) return false;
    const mars = this.data.getPlanet('mars');
    const venus = this.data.getPlanet('venus');
    if (mars.unlock.type !== 'mercury_zone_selected'
      || venus.unlock.type !== 'mercury_zone_selected') {
      return false;
    }

    const planetsToUnlock = [unlocks['mars'], unlocks['venus']].filter(
      (state): state is PlanetUnlockState => state?.status === 'locked',
    );
    if (planetsToUnlock.length === 0) return true;
    const unlockedPlanetIds = new Set(planetsToUnlock.map((state) => state.planetId));
    for (const state of planetsToUnlock) {
      this.gameState.unlockPlanet(state.planetId, year);
      this.eventBus.planetUnlocked$.next({ planetId: state.planetId, unlockedYear: year });
    }

    if (unlockedPlanetIds.has('venus') && venus.unlock.setFlag) {
      this.setUnlockFlag('venus', venus.unlock.setFlag);
    }
    if (planetsToUnlock.length === 2 && !suppressUnlockEvent) this.queueCombinedEvent(year);
    return true;
  }

  private setUnlockFlag(planetId: string, flag: string): void {
    const state = this.gameState.getPlanetUnlockState(planetId);
    if (!state || state.firedFlags.includes(flag)) return;
    this.gameState.setEarthFlag(flag, true);
    this.gameState.markPlanetUnlockFlagFired(planetId, flag);
  }

  private queueCombinedEvent(year: number): void {
    const eventId = 'ce_inner_worlds_unlocked';
    const marsState = this.gameState.getPlanetUnlockState('mars');
    const venusState = this.gameState.getPlanetUnlockState('venus');
    if (!marsState || !venusState || !this.data.getCultureEvent(eventId)) return;
    if (marsState.firedFlags.includes(eventId) || venusState.firedFlags.includes(eventId)) return;

    this.gameState.addToEventQueue({
      eventId,
      occurrenceId: eventId,
      context: { kind: 'global' },
      queuedAtYear: year,
      priority: false,
      wasInterrupted: false,
    });
    this.gameState.markPlanetUnlockFlagFired('mars', eventId);
    this.gameState.markPlanetUnlockFlagFired('venus', eventId);
  }
}
