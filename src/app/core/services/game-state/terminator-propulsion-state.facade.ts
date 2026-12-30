import type {
  MercuryComponentDelivery, MercuryQueueEntry, ResourceStore, TerminatorPropulsionOrderKind,
} from '@app/core/models';
import { applyTerminatorPropulsionFunding, completePropulsionOrder, createTerminatorPropulsionOrder,
  failDueTerminatorUnit, markPropulsionOrderStage, randomForTerminatorIdentity }
  from '../../systems/colonization/terminator-propulsion.reducer';
import { ControlledWaterStateFacade } from './controlled-water-state.facade';
import { updateResources } from './mercury-state.reducer';
import { sameMercuryPayment } from '../../models/mercury-payment';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';

const COMPONENTS = {
  repair: 'venus_terminator_repair',
  upgrade: 'venus_terminator_robust_upgrade',
} as const;

/** Root-owned Terminator propulsion orders, resource debt and delivery mutations. */
export abstract class TerminatorPropulsionStateFacade extends ControlledWaterStateFacade {
  protected creditMercuryResources(incoming: Readonly<ResourceStore>): void {
    const funding = this.receiveTerminatorPropulsionCredit(incoming);
    this._mercuryResources.update(resources => updateResources(resources, funding.remaining));
  }

  startTerminatorPropulsionOrder(
    cityId: string, kind: TerminatorPropulsionOrderKind, orderId: string, year = this.gameYear(),
    expectedCost?: Readonly<ResourceStore>,
  ): boolean {
    const city = this._colonization().venus.terminatorCities[cityId];
    const component = this.data.getMercuryComponent(COMPONENTS[kind]);
    if (!city || !component || !Number.isSafeInteger(year) || year < city.commissionedYear ||
        city.propulsion.upgraded || kind === 'repair' && city.propulsion.failedUnit === null) return false;
    const existing = city.propulsion.orders;
    if (!orderId.trim() || existing.some(order => order.id === orderId)) return false;
    if (kind === 'repair' && existing.some(order => order.kind === 'repair' && order.stage !== 'complete')) return false;
    if (kind === 'upgrade' && (city.propulsion.robustResearchCompletedYear === null ||
        year < city.propulsion.robustResearchCompletedYear ||
        existing.some(order => order.kind === 'upgrade'))) return false;
    const available = this.mercuryAvailableResources();
    const cost = this.quoteMercuryPayment(component.cost);
    if (expectedCost && !sameMercuryPayment(cost, expectedCost)) return false;
    const result = createTerminatorPropulsionOrder(city, orderId, kind,
      cost, available, year);
    if (result.debit.commonOre + result.debit.rareMetals + result.debit.polarVolatiles === 0 &&
        result.order.stage !== 'funding') return false;
    let annualResourceLedger = this._colonization().annualResourceLedger;
    try {
      if (hasResources(result.debit)) annualResourceLedger = recordMercurySink(
        annualResourceLedger, year, 'oneTimePurchases', result.debit);
    } catch (error) { if (error instanceof RangeError) return false; throw error; }
    this._mercuryResources.update(resources => ({
      commonOre: resources.commonOre - result.debit.commonOre,
      rareMetals: resources.rareMetals - result.debit.rareMetals,
      polarVolatiles: resources.polarVolatiles - result.debit.polarVolatiles,
    }));
    this.setColonizationState({ ...this._colonization(), annualResourceLedger, venus: {
      ...this._colonization().venus, terminatorCities: {
        ...this._colonization().venus.terminatorCities, [cityId]: result.city,
      },
    } });
    this.enqueueNextPropulsionOrder(cityId);
    return true;
  }

  failDueVenusTerminatorPropulsion(year: number): string | null {
    const state = this._colonization();
    if (!state.venus) return null;
    const city = Object.values(state.venus.terminatorCities)[0];
    if (!city) return null;
    const result = failDueTerminatorUnit(city, year);
    if (!result.occurrenceId) return null;
    this.setColonizationState({ ...state, venus: { ...state.venus,
      terminatorCities: { ...state.venus.terminatorCities, [city.id]: result.city } } });
    this._earthFlags.update(flags => ({ ...flags, venus_terminator_propulsion_failure: true }));
    return result.occurrenceId;
  }

  completeVenusTerminatorPropulsionResearch(year: number): void {
    const venus = this._colonization().venus;
    const city = venus ? Object.values(venus.terminatorCities)[0] : undefined;
    const availableYear = city?.propulsion.robustResearchAvailableYear;
    if (!city || availableYear === null || availableYear === undefined ||
        city.propulsion.robustResearchCompletedYear !== null || year < availableYear) return;
    this.replaceTerminatorCity({ ...city, propulsion: {
      ...city.propulsion, robustResearchCompletedYear: year,
    } });
  }

  markVenusTerminatorPropulsionInTransit(orderId: string): boolean {
    const city = Object.values(this._colonization().venus.terminatorCities)[0];
    if (!city) return false;
    const updated = markPropulsionOrderStage(city, orderId, 'in_transit');
    if (updated === city) return false;
    this.replaceTerminatorCity(updated);
    return true;
  }

  completeVenusTerminatorPropulsionOrder(
    delivery: MercuryComponentDelivery, year: number,
  ): boolean {
    if (!delivery.projectId || delivery.projectKind !== 'terminator_propulsion' ||
        delivery.targetPlanet !== 'venus') return false;
    const venus = this._colonization().venus;
    const city = venus ? Object.values(venus.terminatorCities)[0] : undefined;
    if (!city) return false;
    const order = city.propulsion.orders.find(item => item.id === delivery.projectId);
    if (!order || delivery.componentId !== COMPONENTS[order.kind]) return false;
    if (!this._mercuryComponentDeliveries().some(item =>
      item.id === delivery.id && item.projectId === delivery.projectId &&
      item.projectKind === delivery.projectKind && item.componentId === delivery.componentId &&
      item.targetPlanet === delivery.targetPlanet)) return false;
    const updated = completePropulsionOrder(city, delivery.projectId, year,
      randomForTerminatorIdentity(delivery.projectId));
    if (updated === city) return false;
    this.replaceTerminatorCity(updated);
    this.enqueueNextPropulsionOrder(updated.id);
    return true;
  }

  receiveTerminatorPropulsionCredit(incoming: Readonly<ResourceStore>): {
    readonly remaining: Readonly<ResourceStore>;
    readonly debtPayment: Readonly<ResourceStore>;
  } {
    const venus = this._colonization().venus;
    const city = venus ? Object.values(venus.terminatorCities)[0] : undefined;
    if (!city || !hasResources(incoming)) return { remaining: incoming, debtPayment: zero() };
    const result = applyTerminatorPropulsionFunding(city, incoming);
    if (result.city === city) return { remaining: incoming, debtPayment: result.debtPayment };
    let annualResourceLedger = this._colonization().annualResourceLedger;
    if (hasResources(result.debtPayment)) {
      annualResourceLedger = recordMercurySink(annualResourceLedger,
        this.gameYear(), 'oneTimePurchases', result.debtPayment);
    }
    this.setColonizationState({ ...this._colonization(), annualResourceLedger, venus: {
      ...venus, terminatorCities: { ...venus.terminatorCities, [city.id]: result.city },
    } });
    this.enqueueNextPropulsionOrder(city.id);
    return {
      remaining: {
        commonOre: incoming.commonOre - result.debtPayment.commonOre,
        rareMetals: incoming.rareMetals - result.debtPayment.rareMetals,
        polarVolatiles: incoming.polarVolatiles - result.debtPayment.polarVolatiles,
      },
      debtPayment: result.debtPayment,
    };
  }

  private enqueueNextPropulsionOrder(cityId: string): void {
    const city = this._colonization().venus.terminatorCities[cityId];
    if (!city) return;
    const order = city.propulsion.orders.find(item => item.stage !== 'complete');
    if (!order || order.stage !== 'funded') return;
    const component = this.data.getMercuryComponent(COMPONENTS[order.kind]);
    if (!component || this._mercuryBuildQueue().some(item =>
      item.projectKind === 'terminator_propulsion' && item.projectId === order.id)) return;
    const queueEntry: MercuryQueueEntry = {
      id: `terminator-propulsion:${order.id}`, componentId: component.id, targetPlanet: 'venus',
      paidCost: { ...order.cost }, progressYears: 0, totalYears: component.buildTimeYears,
      projectId: order.id, projectKind: 'terminator_propulsion',
    };
    this._mercuryBuildQueue.update(queue => [...queue, queueEntry]);
    this.replaceTerminatorCity(markPropulsionOrderStage(city, order.id, 'fabricating'));
  }

  private replaceTerminatorCity(city: import('@app/core/models').TerminatorCityRecord): void {
    const state = this._colonization();
    this.setColonizationState({ ...state, venus: { ...state.venus,
      terminatorCities: { ...state.venus.terminatorCities, [city.id]: city } } });
  }
}

function hasResources(value: Readonly<ResourceStore>): boolean {
  return value.commonOre > 0 || value.rareMetals > 0 || value.polarVolatiles > 0;
}

function zero(): ResourceStore {
  return { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
}
