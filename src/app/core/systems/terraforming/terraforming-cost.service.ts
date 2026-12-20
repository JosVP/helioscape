import { Injectable, inject } from '@angular/core';
import type { TerraformingBoost, TerraformingChoiceDefinition } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';

type TerraformingCost = TerraformingChoiceDefinition['cost'] | TerraformingBoost['cost'];

@Injectable({ providedIn: 'root' })
export class TerraformingCostService {
  private readonly gameState = inject(GameStateService);

  canAffordCost(cost: TerraformingCost): boolean {
    const resources = this.gameState.mercuryAvailableResources();
    const dyson = this.gameState.dysonCoveragePercent();

    if (cost.commonOre && resources.commonOre < cost.commonOre) return false;
    if (cost.rareMetals && resources.rareMetals < cost.rareMetals) return false;
    if (cost.polarVolatiles && resources.polarVolatiles < cost.polarVolatiles) return false;
    if (cost.dysonPercent && dyson < cost.dysonPercent) return false;
    return true;
  }

  deductCost(cost: TerraformingCost): void {
    this.gameState.updateMercuryResources({
      commonOre: cost.commonOre ? -cost.commonOre : 0,
      rareMetals: cost.rareMetals ? -cost.rareMetals : 0,
      polarVolatiles: cost.polarVolatiles ? -cost.polarVolatiles : 0,
    });
  }
}
