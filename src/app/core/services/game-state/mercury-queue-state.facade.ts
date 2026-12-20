import type { PlacedBuilding, ResourceStore } from '@app/core/models';
import { addColonizationResources } from '../../systems/colonization/colonization-resources';
import { moveMercuryBuildOrder, prepareMercuryBuildOrderCancellation } from './mercury-build-order.reducer';
import { CultureStateFacade } from './culture-state.facade';

export abstract class MercuryQueueStateFacade extends CultureStateFacade {
  protected abstract creditMercuryResources(incoming: Readonly<ResourceStore>): void;

  placeMercuryBuilding(building: PlacedBuilding): boolean {
    if (!isWholeCost(building.paidCost) || !canPay(this.mercuryAvailableResources(), building.paidCost)) return false;
    this._mercuryResources.update(resources => ({
      commonOre: resources.commonOre - building.paidCost.commonOre,
      rareMetals: resources.rareMetals - building.paidCost.rareMetals,
      polarVolatiles: resources.polarVolatiles - building.paidCost.polarVolatiles,
    }));
    this._mercuryBuildings.update(buildings => [...buildings, building]);
    this.recordAnnualMercurySink(this.gameYear(), 'oneTimePurchases', building.paidCost);
    return true;
  }

  moveMercuryBuildOrder(orderId: string, direction: 'up' | 'down'): boolean {
    const result = moveMercuryBuildOrder(this._mercuryBuildQueue(), orderId, direction);
    if (!result) return false;
    this._mercuryBuildQueue.set(result);
    return true;
  }

  cancelMercuryQueueEntry(id: string): boolean {
    const cancellation = prepareMercuryBuildOrderCancellation(this._mercuryBuildQueue(), id);
    if (!cancellation) return false;
    const resources = addColonizationResources(this._mercuryResources(), cancellation.refund);
    if (!isWholeCost(resources)) return false;
    this._mercuryBuildQueue.set(cancellation.queue);
    this.creditMercuryResources(cancellation.refund);
    return true;
  }

  cancelMercuryBuilding(id: string): boolean {
    const buildings = this._mercuryBuildings();
    const building = buildings.find(item => item.id === id);
    if (!building || building.status !== 'building' || building.buildProgressYears !== 0
      || !isWholeCost(building.paidCost)) return false;
    const refunded = addColonizationResources(this._mercuryResources(), building.paidCost);
    if (!isWholeCost(refunded)) return false;
    this._mercuryBuildings.set(buildings.filter(item => item.id !== id));
    this.creditMercuryResources(building.paidCost);
    return true;
  }
}

function isWholeCost(value: Readonly<ResourceStore>): boolean {
  return [value.commonOre, value.rareMetals, value.polarVolatiles]
    .every(amount => Number.isSafeInteger(amount) && amount >= 0);
}

function canPay(available: Readonly<ResourceStore>, cost: Readonly<ResourceStore>): boolean {
  return available.commonOre >= cost.commonOre && available.rareMetals >= cost.rareMetals
    && available.polarVolatiles >= cost.polarVolatiles;
}
