import type { PlacedBuilding, ResourceStore } from '@app/core/models';
import { addColonizationResources } from '../../systems/colonization/colonization-resources';
import { moveMercuryBuildOrder, prepareMercuryBuildOrderCancellation } from './mercury-build-order.reducer';
import { CultureStateFacade } from './culture-state.facade';
import { sameMercuryPayment } from '../../models/mercury-payment';
import { isMercuryBuildingAtLimit } from '@app/shared/utils/mercury-building-slot.utils';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';
import type { MercuryQueueEntry } from '@app/core/models';

export abstract class MercuryQueueStateFacade extends CultureStateFacade {
  protected abstract creditMercuryResources(incoming: Readonly<ResourceStore>): void;

  placeMercuryBuilding(building: PlacedBuilding, ignoreCost = false): boolean {
    const definition = this.data.getMercuryBuilding(building.buildingId);
    if (!definition || this._mercuryBuildings().some(item => item.id === building.id)
      || definition.unlockCondition && !this._completedTechs().includes(definition.unlockCondition)
      || isMercuryBuildingAtLimit(definition, this._mercuryBuildings()) || !ignoreCost &&
      !sameMercuryPayment(this.quoteMercuryPayment(definition.cost), building.paidCost)) return false;
    if (!isWholeCost(building.paidCost) || !canPay(this.mercuryAvailableResources(), building.paidCost)) return false;
    const ledger = recordMercurySink(this._colonization().annualResourceLedger,
      this.gameYear(), 'oneTimePurchases', building.paidCost);
    this._mercuryResources.update(resources => ({
      commonOre: resources.commonOre - building.paidCost.commonOre,
      rareMetals: resources.rareMetals - building.paidCost.rareMetals,
      polarVolatiles: resources.polarVolatiles - building.paidCost.polarVolatiles,
    }));
    this._mercuryBuildings.update(buildings => [...buildings, building]);
    this._colonization.update(state => ({ ...state, annualResourceLedger: ledger }));
    return true;
  }

  /** Accept a single normal fabricated order with a freshly validated cost, without a second debit. */
  commitMercuryComponentOrder(entry: MercuryQueueEntry): boolean {
    const definition = entry.targetPlanet === 'mercury'
      ? this.data.getMercuryBuilding(entry.componentId) : this.data.getMercuryComponent(entry.componentId);
    if (!definition || 'projectOnly' in definition && definition.projectOnly
      || definition.unlockCondition && !this._completedTechs().includes(definition.unlockCondition)
        && !this._earthFlags()[definition.unlockCondition]
      || entry.progressYears !== 0 || entry.totalYears !== definition.buildTimeYears
      || entry.projectId !== undefined || entry.projectKind !== undefined
      || this._mercuryBuildQueue().some(item => item.id === entry.id)
      || !this.payMercuryPayment(definition.cost, entry.paidCost)) return false;
    this._mercuryBuildQueue.update(queue => [...queue, entry]);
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
