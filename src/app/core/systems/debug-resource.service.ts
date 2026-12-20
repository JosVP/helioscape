import { Injectable, effect, inject, untracked } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';

export const DEBUG_RESOURCE_AMOUNT = 9999;

@Injectable({ providedIn: 'root' })
export class DebugResourceService {
  private readonly debug = inject(DebugService);
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  constructor() {
    effect(() => {
      const enabled = this.debug.mercuryUnlimitedResources();
      const resources = this.gameState.mercuryResources();
      this.gameState.isPaused();
      if (!enabled || this.hasDebugAmount(resources)) return;

      untracked(() => {
        if (!this.commandBoundary.synchronize()) return;
        this.gameState.updateMercuryResources({
          commonOre: DEBUG_RESOURCE_AMOUNT - resources.commonOre,
          rareMetals: DEBUG_RESOURCE_AMOUNT - resources.rareMetals,
          polarVolatiles: DEBUG_RESOURCE_AMOUNT - resources.polarVolatiles,
        });
      });
    });
  }

  private hasDebugAmount(resources: ResourceStore): boolean {
    return resources.commonOre === DEBUG_RESOURCE_AMOUNT
      && resources.rareMetals === DEBUG_RESOURCE_AMOUNT
      && resources.polarVolatiles === DEBUG_RESOURCE_AMOUNT;
  }
}
