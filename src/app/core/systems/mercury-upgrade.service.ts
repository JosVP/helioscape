import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import type { MercuryOverdrivePurchaseEvaluation } from './mercury-overdrive-purchase';

@Injectable({ providedIn: 'root' })
export class MercuryUpgradeService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);

  buyUpgrade(upgradeId: string): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    const upgrade = this.data.getMercuryUpgrade(upgradeId);
    if (!upgrade) return false;

    const purchased = this.gameState.mercuryPurchasedUpgrades();
    if (purchased.includes(upgrade.id)) return false;

    const prereqsMet = upgrade.prerequisites.every((id) => purchased.includes(id));
    if (!prereqsMet) return false;

    return this.gameState.buyMercuryUpgrade(upgradeId, this.gameState.quoteMercuryPayment(upgrade.cost));
  }

  evaluateBuildingOverdrivePurchase(buildingId: string): MercuryOverdrivePurchaseEvaluation {
    return this.gameState.evaluateBuildingOverdrivePurchase(buildingId);
  }

  purchaseBuildingOverdrive(buildingId: string, expectedTier: 1 | 2): boolean {
    const expected = this.gameState.evaluateBuildingOverdrivePurchase(buildingId);
    if (expected.status !== 'ready' || expected.tier.tier !== expectedTier) return false;
    if (!this.commandBoundary.synchronize()) return false;
    return this.gameState.purchaseMercuryBuildingOverdrive(buildingId, expectedTier, expected.tier.cost);
  }

}
