import type { MercuryOverdrivePurchaseEvaluation } from '../../systems/mercury-overdrive-purchase';
import { evaluateMercuryOverdrivePurchase } from '../../systems/mercury-overdrive-purchase';
import { MercuryQueueStateFacade } from './mercury-queue-state.facade';
import type { ResourceStore } from '@app/core/models';
import { sameMercuryPayment } from '../../models/mercury-payment';

export abstract class MercuryOverdriveStateFacade extends MercuryQueueStateFacade {
  purchaseMercuryBuildingOverdrive(buildingId: string, expectedTier: 1 | 2,
    expectedCost?: Readonly<ResourceStore>): boolean {
    const evaluation = this.evaluateBuildingOverdrivePurchase(buildingId);
    if (evaluation.status !== 'ready' || evaluation.tier.tier !== expectedTier
      || expectedCost && !sameMercuryPayment(expectedCost, evaluation.tier.cost)) return false;
    const cost = evaluation.tier.cost;
    const definition = this.data.getMercuryOverdriveTier(expectedTier);
    if (!definition || !this.payMercuryPayment(definition.cost, cost)) return false;
    this._mercuryBuildingOverdriveTiers.update(tiers => ({ ...tiers, [buildingId]: expectedTier }));
    return true;
  }

  evaluateBuildingOverdrivePurchase(buildingId: string): MercuryOverdrivePurchaseEvaluation {
    const building = this._mercuryBuildings().find(item => item.id === buildingId);
    const definition = building ? this.data.getMercuryBuilding(building.buildingId) : undefined;
    return evaluateMercuryOverdrivePurchase({
      building,
      eligibleBuilding: building?.buildingId === 'factory' || (definition?.minerCapacity ?? 0) > 0,
      currentTier: this._mercuryBuildingOverdriveTiers()[buildingId] ?? 0,
      researched: this._completedTechs().includes('overdrive'),
      completedMilestones: this._completedMilestones(),
      availableResources: this.mercuryAvailableResources(),
      tiers: this.data.getAllMercuryOverdriveTiers().map(tier =>
        ({ ...tier, cost: this.quoteMercuryPayment(tier.cost) })),
    });
  }

  buyMercuryUpgrade(upgradeId: string, expectedCost: Readonly<ResourceStore>): boolean {
    const upgrade = this.data.getMercuryUpgrade(upgradeId);
    const purchased = this._mercuryPurchasedUpgrades();
    if (!upgrade || purchased.includes(upgradeId)
      || !upgrade.prerequisites.every(id => purchased.includes(id))
      || !this.payMercuryPayment(upgrade.cost, expectedCost)) return false;
    this._mercuryPurchasedUpgrades.set([...purchased, upgradeId]);
    return true;
  }
}
