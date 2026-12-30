import { Injectable, inject } from '@angular/core';
import type {
  MercuryBuilding,
  MercuryComponent,
  MercuryUpgrade,
} from '@app/core/services/data.service';
import type { MercuryDestinationId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { isMercuryBuildingAtLimit } from '@app/shared/utils/mercury-building-slot.utils';
import { canPayMercuryPayment } from '@app/core/models/mercury-payment';

@Injectable({ providedIn: 'root' })
export class MercurySidebarLogicService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly mercuryBuild = inject(MercuryBuildService);

  canTrainUnit(unit: MercuryBuilding): boolean {
    if (unit.id === 'miner' && !this.mercuryBuild.canTrainMiner()) return false;
    const res = this.gameState.mercuryAvailableResources();
    return canPayMercuryPayment(res, this.gameState.quoteMercuryPayment(unit.cost));
  }

  canAffordBuilding(building: MercuryBuilding): boolean {
    const resources = this.gameState.mercuryAvailableResources();
    return canPayMercuryPayment(resources, this.gameState.quoteMercuryPayment(building.cost));
  }

  buildingBlockReason(building: MercuryBuilding): string | null {
    const buildings = this.gameState.mercuryBuildings();
    if (isMercuryBuildingAtLimit(building, buildings)) {
      const count = buildings.filter((placed) => placed.buildingId === building.id).length;
      return `We have reached the limit: ${count}/${building.maxInstances} (including construction).`;
    }
    return this.canAffordBuilding(building) ? null : 'We need more resources.';
  }

  getComponentIconPath(componentId: string): string {
    const icon = this.data.getMercuryComponent(componentId)?.icon;
    if (icon) return icon;
    const kebab = componentId.replace(/([A-Z])/g, (match) => `-${match.toLowerCase()}`);
    return `assets/ai/svg/components/${kebab}.svg`;
  }

  canQueue(component: MercuryComponent, targetPlanet: MercuryDestinationId): boolean {
    const completedTechs = this.gameState.completedTechs();
    if (component.unlockCondition !== null && !completedTechs.includes(component.unlockCondition)) {
      return false;
    }
    if (!this.mercuryBuild.canBuildComponent(component.id, targetPlanet)) {
      return false;
    }

    const res = this.gameState.mercuryAvailableResources();
    return canPayMercuryPayment(res, this.gameState.quoteMercuryPayment(component.cost));
  }

  queueBlockReason(component: MercuryComponent, targetPlanet: MercuryDestinationId): string | null {
    const completedTechs = this.gameState.completedTechs();
    if (component.unlockCondition !== null && !completedTechs.includes(component.unlockCondition)) {
      return `Requires: ${component.unlockCondition}`;
    }
    if (!this.mercuryBuild.canBuildComponent(component.id, targetPlanet)) {
      const max = component.maxInstances;
      if (max === 1) return 'Already built or queued';
      return `${this.mercuryBuild.countQueuedAndBuilt(component.id, targetPlanet)} / ${max} built`;
    }

    const res = this.gameState.mercuryAvailableResources();
    const missing: string[] = [];
    const cost = this.gameState.quoteMercuryPayment(component.cost);
    this.addMissingCost(missing, res.commonOre, cost.commonOre, 'ore');
    this.addMissingCost(missing, res.rareMetals, cost.rareMetals, 'metals');
    this.addMissingCost(missing, res.polarVolatiles, cost.polarVolatiles, 'vol');
    return missing.length ? `Need: ${missing.join(', ')}` : null;
  }

  isUpgradePurchased(upgradeId: string): boolean {
    return this.gameState.mercuryPurchasedUpgrades().includes(upgradeId);
  }

  canBuyUpgrade(upgrade: MercuryUpgrade): boolean {
    if (this.isUpgradePurchased(upgrade.id)) return false;
    const purchased = this.gameState.mercuryPurchasedUpgrades();
    if (!upgrade.prerequisites.every((id) => purchased.includes(id))) return false;

    const available = this.gameState.mercuryAvailableResources();
    return canPayMercuryPayment(available, this.gameState.quoteMercuryPayment(upgrade.cost));
  }

  private addMissingCost(missing: string[], have: number, need: number, label: string): void {
    if (need > 0 && have < need) {
      missing.push(`${need - have} ${label}`);
    }
  }
}
