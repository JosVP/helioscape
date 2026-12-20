import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import type { MercuryOverdrivePurchaseEvaluation } from './mercury-overdrive-purchase';
import { evaluateMercuryOverdrivePurchase } from './mercury-overdrive-purchase';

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

    const available = this.gameState.mercuryAvailableResources();
    if (
      available.commonOre < upgrade.cost.commonOre ||
      available.rareMetals < upgrade.cost.rareMetals ||
      available.polarVolatiles < upgrade.cost.polarVolatiles
    ) {
      return false;
    }

    this.gameState.updateMercuryResources({
      commonOre: -upgrade.cost.commonOre,
      rareMetals: -upgrade.cost.rareMetals,
      polarVolatiles: -upgrade.cost.polarVolatiles,
    });
    this.gameState.purchaseMercuryUpgrade(upgradeId);

    return true;
  }

  evaluateBuildingOverdrivePurchase(buildingId: string): MercuryOverdrivePurchaseEvaluation {
    const building = this.gameState.mercuryBuildings().find(item => item.id === buildingId);
    const definition = building ? this.data.getMercuryBuilding(building.buildingId) : undefined;
    return evaluateMercuryOverdrivePurchase({
      building,
      eligibleBuilding: building?.buildingId === 'factory' || (definition?.minerCapacity ?? 0) > 0,
      currentTier: this.gameState.mercuryBuildingOverdriveTiers()[buildingId] ?? 0,
      researched: this.gameState.completedTechs().includes('overdrive'),
      completedMilestones: this.gameState.completedMilestones(),
      availableResources: this.gameState.mercuryAvailableResources(),
      tiers: this.data.getAllMercuryOverdriveTiers(),
    });
  }

  purchaseBuildingOverdrive(buildingId: string): boolean {
    if (!this.commandBoundary.synchronize()) return false;
    const evaluation = this.evaluateBuildingOverdrivePurchase(buildingId);
    return evaluation.status === 'ready'
      && this.gameState.purchaseMercuryBuildingOverdrive(buildingId, evaluation.tier.tier);
  }

}
