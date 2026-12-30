import { Injectable, inject } from '@angular/core';
import type { TerraformingBoost, TerraformingChoiceDefinition } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';

type TerraformingCost = TerraformingChoiceDefinition['cost'] | TerraformingBoost['cost'];

@Injectable({ providedIn: 'root' })
export class TerraformingCostService {
  private readonly gameState = inject(GameStateService);

  canAffordCost(cost: TerraformingCost): boolean {
    const resources = this.gameState.mercuryAvailableResources();
    const payment = this.gameState.quoteMercuryPayment(cost);
    const dyson = this.gameState.dysonCoveragePercent();

    if (resources.commonOre < payment.commonOre) return false;
    if (resources.rareMetals < payment.rareMetals) return false;
    if (resources.polarVolatiles < payment.polarVolatiles) return false;
    if (cost.dysonPercent && dyson < cost.dysonPercent) return false;
    return true;
  }

  deductCost(cost: TerraformingCost): boolean {
    return this.canAffordCost(cost)
      && this.gameState.payMercuryPayment(cost, this.gameState.quoteMercuryPayment(cost));
  }
}
