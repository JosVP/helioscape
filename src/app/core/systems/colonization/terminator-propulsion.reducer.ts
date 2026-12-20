import type { ResourceStore } from '../../models/mercury-state.model';
import type { TerminatorCityRecord } from '../../models/colonization-site.model';
import type {
  TerminatorPropulsionOrder, TerminatorPropulsionOrderKind, TerminatorPropulsionState,
} from '../../models/terminator-propulsion.model';

export interface TerminatorFailureResult {
  readonly city: TerminatorCityRecord;
  readonly occurrenceId: string | null;
}

export interface TerminatorFundingResult {
  readonly city: TerminatorCityRecord;
  readonly debtPayment: Readonly<ResourceStore>;
  readonly newlyFundedOrderIds: readonly string[];
}

export function createTerminatorPropulsionState(
  commissionedYear: number,
  random: () => number = Math.random,
): TerminatorPropulsionState {
  return {
    unitCount: 3, failedUnit: null, failureCount: 0, firstFailureYear: null,
    nextFailureYear: commissionedYear + sampleFailureInterval(random),
    robustResearchAvailableYear: null, robustResearchCompletedYear: null,
    upgraded: false, orders: [],
  };
}

export function failDueTerminatorUnit(
  city: TerminatorCityRecord,
  year: number,
): TerminatorFailureResult {
  const propulsion = city.propulsion;
  if (propulsion.upgraded || propulsion.failedUnit !== null || propulsion.nextFailureYear === null ||
      propulsion.nextFailureYear > year) return { city, occurrenceId: null };
  const failureCount = propulsion.failureCount + 1;
  const occurrenceId = `terminator-propulsion:${city.id}:${failureCount}`;
  return {
    city: { ...city, propulsion: {
      ...propulsion, failedUnit: ((failureCount - 1) % propulsion.unitCount) as 0 | 1 | 2,
      failureCount, firstFailureYear: propulsion.firstFailureYear ?? year,
      nextFailureYear: null,
      robustResearchAvailableYear: propulsion.robustResearchAvailableYear ?? year,
    } },
    occurrenceId,
  };
}

export function createTerminatorPropulsionOrder(
  city: TerminatorCityRecord,
  id: string,
  kind: TerminatorPropulsionOrderKind,
  cost: Readonly<ResourceStore>,
  available: Readonly<ResourceStore>,
  year: number,
): { readonly city: TerminatorCityRecord; readonly debit: Readonly<ResourceStore>; readonly order: TerminatorPropulsionOrder } {
  const paid = {
    commonOre: Math.min(cost.commonOre, available.commonOre),
    rareMetals: Math.min(cost.rareMetals, available.rareMetals),
    polarVolatiles: Math.min(cost.polarVolatiles, available.polarVolatiles),
  };
  const debt = {
    commonOre: cost.commonOre - paid.commonOre,
    rareMetals: cost.rareMetals - paid.rareMetals,
    polarVolatiles: cost.polarVolatiles - paid.polarVolatiles,
  };
  const stage: TerminatorPropulsionOrder['stage'] = hasDebt(debt) ? 'funding' : 'funded';
  const order: TerminatorPropulsionOrder = {
    id, kind, stage,
    cost: { ...cost }, paid, debt, orderedYear: year, completedYear: null,
  };
  return {
    city: { ...city, propulsion: { ...city.propulsion, orders: [...city.propulsion.orders, order] } },
    debit: paid,
    order,
  };
}

export function applyTerminatorPropulsionFunding(
  city: TerminatorCityRecord,
  incoming: Readonly<ResourceStore>,
): TerminatorFundingResult {
  const debtPayment = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
  const fundedIds: string[] = [];
  let remainder = { ...incoming };
  let changed = false;
  const orders = city.propulsion.orders.map(order => {
    if (order.stage !== 'funding') return order;
    const debt = {
      commonOre: Math.max(0, order.debt.commonOre - remainder.commonOre),
      rareMetals: Math.max(0, order.debt.rareMetals - remainder.rareMetals),
      polarVolatiles: Math.max(0, order.debt.polarVolatiles - remainder.polarVolatiles),
    };
    const stage: TerminatorPropulsionOrder['stage'] = hasDebt(debt) ? 'funding' : 'funded';
    const used = {
      commonOre: order.debt.commonOre - debt.commonOre,
      rareMetals: order.debt.rareMetals - debt.rareMetals,
      polarVolatiles: order.debt.polarVolatiles - debt.polarVolatiles,
    };
    remainder = {
      commonOre: remainder.commonOre - used.commonOre,
      rareMetals: remainder.rareMetals - used.rareMetals,
      polarVolatiles: remainder.polarVolatiles - used.polarVolatiles,
    };
    if (!hasDebt(debt)) fundedIds.push(order.id);
    if (!hasAny(used)) return order;
    changed = true;
    debtPayment.commonOre += used.commonOre;
    debtPayment.rareMetals += used.rareMetals;
    debtPayment.polarVolatiles += used.polarVolatiles;
    return {
      ...order,
      stage,
      paid: {
        commonOre: order.paid.commonOre + used.commonOre,
        rareMetals: order.paid.rareMetals + used.rareMetals,
        polarVolatiles: order.paid.polarVolatiles + used.polarVolatiles,
      },
      debt,
    };
  });
  return {
    city: changed ? { ...city, propulsion: { ...city.propulsion, orders } } : city,
    debtPayment,
    newlyFundedOrderIds: fundedIds,
  };
}

export function markPropulsionOrderStage(
  city: TerminatorCityRecord,
  orderId: string,
  stage: 'fabricating' | 'in_transit',
): TerminatorCityRecord {
  const orders = city.propulsion.orders.map(order =>
    order.id === orderId && (order.stage === 'funded' || order.stage === 'fabricating')
      ? { ...order, stage } : order);
  return orders.every((order, index) => order === city.propulsion.orders[index])
    ? city : { ...city, propulsion: { ...city.propulsion, orders } };
}

export function completePropulsionOrder(
  city: TerminatorCityRecord,
  orderId: string,
  year: number,
  random: () => number = Math.random,
): TerminatorCityRecord {
  const order = city.propulsion.orders.find(item => item.id === orderId);
  if (!order || order.stage !== 'in_transit' || year < order.orderedYear) return city;
  const orders = city.propulsion.orders.map(item => item.id === orderId
    ? { ...item, stage: 'complete' as const, completedYear: year } : item);
  const base = { ...city.propulsion, orders };
  if (order.kind === 'upgrade') {
    return { ...city, propulsion: { ...base, failedUnit: null, nextFailureYear: null, upgraded: true } };
  }
  if (city.propulsion.failedUnit === null || city.propulsion.upgraded) return city;
  return {
    ...city,
    propulsion: { ...base, failedUnit: null, nextFailureYear: year + sampleFailureInterval(random) },
  };
}

export function sampleFailureInterval(random: () => number): number {
  return 100 + Math.floor(Math.max(0, Math.min(0.999999999, random())) * 101);
}

export function randomForTerminatorIdentity(identity: string): () => number {
  let hash = 2_166_136_261;
  for (const character of identity) hash = Math.imul(hash ^ character.charCodeAt(0), 16_777_619);
  const fraction = (hash >>> 0) / 4_294_967_296;
  return () => fraction;
}

function hasDebt(value: Readonly<ResourceStore>): boolean {
  return value.commonOre > 0 || value.rareMetals > 0 || value.polarVolatiles > 0;
}

function hasAny(value: Readonly<ResourceStore>): boolean {
  return value.commonOre > 0 || value.rareMetals > 0 || value.polarVolatiles > 0;
}
