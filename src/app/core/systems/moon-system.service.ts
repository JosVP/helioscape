import { Injectable, inject } from '@angular/core';
import type { CelestialMoonId, MoonData, MoonOperationalState, MoonParentId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

const PARENT_NAMES: Readonly<Record<MoonParentId, string>> = {
  earth: 'Earth',
  mars: 'Mars',
  venus: 'Venus',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
};

/** Resolves each moon's live parent and fate from persisted terraforming state. */
@Injectable({ providedIn: 'root' })
export class MoonSystemService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  isMoon(id: string): boolean {
    return this.data.getMoonData(id) !== undefined;
  }

  isDestroyed(moonId: string): boolean {
    return this.gameState.jovianMoonMissions?.()[moonId]?.status === 'destroyed' ||
      (moonId === 'europa' && this.gameState.europaState().impacted);
  }

  getState(moonId: CelestialMoonId): MoonOperationalState {
    const moon = this.data.getMoonData(moonId);
    if (!moon) throw new Error(`MoonSystemService: unknown moon "${moonId}"`);
    const mission = this.gameState.jovianMoonMissions?.()[moonId];
    if (this.isDestroyed(moonId)) {
      const parentId = mission?.destinationPlanetId ?? (moonId === 'europa' ? 'venus' : moon.nativeParentId);
      return {
        moonId, parentId, parentDisplayName: PARENT_NAMES[parentId], status: 'destroyed',
        statusLabel: `Consumed by ${PARENT_NAMES[parentId]} impact`,
      };
    }
    if (mission?.status === 'in_transit' && mission.destinationPlanetId) {
      return {
        moonId,
        parentId: 'jupiter',
        parentDisplayName: 'Jupiter',
        status: 'native_orbit',
        statusLabel: `In transit to ${PARENT_NAMES[mission.destinationPlanetId]}`,
      };
    }
    const capturedParent = mission?.status === 'captured'
      ? mission.destinationPlanetId
      : this.findCapturedParent(moonId);
    if (capturedParent) {
      return {
        moonId,
        parentId: capturedParent,
        parentDisplayName: PARENT_NAMES[capturedParent],
        status: 'relocated_orbit',
        statusLabel: `Relocated to ${PARENT_NAMES[capturedParent]} orbit`,
      };
    }
    return this.nativeState(moon);
  }

  private nativeState(moon: MoonData): MoonOperationalState {
    return {
      moonId: moon.id,
      parentId: moon.nativeParentId,
      parentDisplayName: moon.nativeParentDisplayName,
      status: 'native_orbit',
      statusLabel: `Native orbit of ${moon.nativeParentDisplayName}`,
    };
  }

  private findCapturedParent(moonId: CelestialMoonId): 'mars' | 'venus' | null {
    for (const planetId of ['mars', 'venus'] as const) {
      const state = this.gameState.terraforming()[planetId];
      if (state?.stateFlags['capturedMoonId'] === moonId &&
          state.crossPlanetFlagsSet.includes(`moon_captured_${planetId}_orbit`)) return planetId;
    }
    return null;
  }
}
