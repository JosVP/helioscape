import { Injectable, inject } from '@angular/core';
import type { ColonizationPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from './colonization.service';
import type { ColonizationUnlockEvaluation } from './colonization/colonization-unlock';

export interface ColonizationDebugInspection {
  readonly unlock: ColonizationUnlockEvaluation;
  readonly adjacency: Readonly<Record<string, readonly string[]>>;
}

/** Dev-mode-only colonization controls. All mutations are inert in production. */
@Injectable({ providedIn: 'root' })
export class ColonizationDebugService {
  private readonly debug = inject(DebugService);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly colonization = inject(ColonizationService);

  seedSettlers(planetId: ColonizationPlanetId, amount: number): boolean {
    if (!this.debug.debugEnabled() || !Number.isFinite(amount)) return false;
    this.gameState.addColonizationSettlers(planetId, Math.floor(amount));
    return true;
  }

  setSettlementPopulation(planetId: ColonizationPlanetId,
    settlementId: string, population: number): boolean {
    if (!this.debug.debugEnabled() || !Number.isFinite(population) ||
        !this.gameState.colonization()[planetId].settlements[settlementId]) return false;
    this.gameState.setColonizationSettlementPopulation(planetId, settlementId, population);
    return true;
  }

  inspect(planetId: ColonizationPlanetId): ColonizationDebugInspection | null {
    if (!this.debug.debugEnabled()) return null;
    const definition = this.data.getColonizationPlanet(planetId);
    return {
      unlock: this.colonization.getUnlockEvaluation(planetId),
      adjacency: Object.fromEntries(definition.regions.map((region) =>
        [region.id, [...region.neighborRegionIds]])),
    };
  }
}
