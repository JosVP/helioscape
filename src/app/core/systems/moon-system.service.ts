import { Injectable, inject } from '@angular/core';
import type { CelestialMoonId, MoonData, MoonOperationalState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

/** Resolves each moon's live parent and fate from persisted terraforming state. */
@Injectable({ providedIn: 'root' })
export class MoonSystemService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  isMoon(id: string): boolean {
    return this.data.getMoonData(id) !== undefined;
  }

  isDestroyed(moonId: string): boolean {
    return moonId === 'europa' && (this.gameState.europaImpactMission().status === 'destroyed' ||
      this.gameState.europaState().impacted);
  }

  getState(moonId: CelestialMoonId): MoonOperationalState {
    const moon = this.data.getMoonData(moonId);
    if (!moon) throw new Error(`MoonSystemService: unknown moon "${moonId}"`);
    const mission = moonId === 'europa' ? this.gameState.europaImpactMission() : null;
    if (this.isDestroyed(moonId)) {
      return {
        moonId, parentId: 'venus', parentDisplayName: 'Venus', status: 'destroyed',
        statusLabel: 'Consumed by Venus impact',
      };
    }
    if (mission?.status === 'in_transit') {
      return {
        moonId,
        parentId: 'jupiter',
        parentDisplayName: 'Jupiter',
        status: 'native_orbit',
        statusLabel: 'In transit to Venus',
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
}
