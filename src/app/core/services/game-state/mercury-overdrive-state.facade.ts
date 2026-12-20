import type { MercuryOverdrivePurchaseEvaluation } from '../../systems/mercury-overdrive-purchase';
import { evaluateMercuryOverdrivePurchase } from '../../systems/mercury-overdrive-purchase';
import { MercuryQueueStateFacade } from './mercury-queue-state.facade';

export abstract class MercuryOverdriveStateFacade extends MercuryQueueStateFacade {
  purchaseMercuryBuildingOverdrive(buildingId: string, expectedTier: 1 | 2): boolean {
    const evaluation = this.evaluateBuildingOverdrivePurchase(buildingId);
    if (evaluation.status !== 'ready' || evaluation.tier.tier !== expectedTier) return false;
    const cost = evaluation.tier.cost;
    this._mercuryResources.update(resources => ({
      commonOre: resources.commonOre - cost.commonOre,
      rareMetals: resources.rareMetals - cost.rareMetals,
      polarVolatiles: resources.polarVolatiles - cost.polarVolatiles,
    }));
    this._mercuryBuildingOverdriveTiers.update(tiers => ({ ...tiers, [buildingId]: expectedTier }));
    this.recordAnnualMercurySink(this.gameYear(), 'oneTimePurchases', cost);
    return true;
  }

  private evaluateBuildingOverdrivePurchase(buildingId: string): MercuryOverdrivePurchaseEvaluation {
    const building = this._mercuryBuildings().find(item => item.id === buildingId);
    const definition = building ? this.data.getMercuryBuilding(building.buildingId) : undefined;
    return evaluateMercuryOverdrivePurchase({
      building,
      eligibleBuilding: building?.buildingId === 'factory' || (definition?.minerCapacity ?? 0) > 0,
      currentTier: this._mercuryBuildingOverdriveTiers()[buildingId] ?? 0,
      researched: this._completedTechs().includes('overdrive'),
      completedMilestones: this._completedMilestones(),
      availableResources: this.mercuryAvailableResources(),
      tiers: this.data.getAllMercuryOverdriveTiers(),
    });
  }
}
