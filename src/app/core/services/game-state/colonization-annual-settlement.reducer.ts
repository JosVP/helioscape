import type { ColonizationState, ResourceStore } from '@app/core/models';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { ColonizationAnnualEconomyResult } from '../../models/colonization-annual-economy.model';
import type { RegionalOrCloudSettlementRecord } from '../../models/colonization-settlement.model';
import type { TerminatorCityRecord } from '../../models/colonization-site.model';
import type { ColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { allocatePopulationIncrement } from '../../systems/colonization/colonization-secondary-focus';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { getReservedIncomingResidents } from '../../systems/colonization/colonization-cloud-growth-reservations';
import { applyTerminatorRelocationArrivals } from './terminator-relocation-annual.reducer';

export interface ApplyColonizationAnnualResult {
  readonly applied: boolean;
  readonly colonization: ColonizationState;
  readonly resources: ResourceStore;
}

const CURRENCIES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;

/** One synchronous compare-and-commit for yearly reserves, production carry and Mercury imports. */
export function applyColonizationAnnualSettlement(current: ColonizationState,
  resources: ResourceStore, available: Readonly<ResourceStore>, input: ColonizationAnnualInput,
  result: ColonizationAnnualEconomyResult): ApplyColonizationAnnualResult {
  if (result.status !== 'ready' || current !== input.basisState
    || resources !== input.basisResources || available !== input.basisAvailableResources
    || !matchesAnnualQuery(input, result) || !isAffordable(result.payment, available)
    || !paymentMatchesAvailable(result, available)) {
    return { applied: false, colonization: current, resources };
  }
  const updates = new Map(result.planets.map(planet => [planet.planetId, planet]));
  const mars = updates.get('mars');
  const venus = updates.get('venus');
  if (!mars || !venus || result.year !== input.query.year) {
    return { applied: false, colonization: current, resources };
  }
  const grownState = applyAnnualGrowth(input.stateAfterProductionCredit,
    input.growthCandidates);
  if (!grownState) return { applied: false, colonization: current, resources };
  const growthState = applyTerminatorRelocationArrivals(grownState, result.year);
  if (!growthState) return { applied: false, colonization: current, resources };
  const colonization: ColonizationState = {
    ...growthState,
    mars: { ...growthState.mars, reserves: mars.endingReserves },
    venus: { ...growthState.venus, reserves: venus.endingReserves },
  };
  const nextResources: ResourceStore = {
    commonOre: resources.commonOre - result.payment.commonOre,
    rareMetals: resources.rareMetals - result.payment.rareMetals,
    polarVolatiles: resources.polarVolatiles - result.payment.polarVolatiles,
  };
  return { applied: true, colonization, resources: nextResources };
}

function matchesAnnualQuery(input: ColonizationAnnualInput,
  result: Extract<ColonizationAnnualEconomyResult, { status: 'ready' }>): boolean {
  const expected = settleColonizationAnnualEconomy(input.query);
  if (expected.status !== 'ready' || expected.year !== result.year
    || expected.planets.length !== result.planets.length
    || !sameResources(expected.payment, result.payment)
    || !sameResources(expected.remainingResources, result.remainingResources)) return false;
  return expected.planets.every((planet, index) => {
    const actual = result.planets[index];
    return actual !== undefined && planet.planetId === actual.planetId
      && sameColonyAmounts(planet.endingReserves, actual.endingReserves)
      && sameColonyAmounts(planet.requestedImports, actual.requestedImports)
      && sameColonyAmounts(planet.imported, actual.imported)
      && sameColonyAmounts(planet.unmet, actual.unmet)
      && sameResources(planet.payment, actual.payment);
  });
}

function sameResources(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function sameColonyAmounts(left: Readonly<ColonyResourceAmounts>,
  right: Readonly<ColonyResourceAmounts>): boolean {
  return left.food === right.food && left.minerals === right.minerals
    && left.components === right.components;
}

function applyAnnualGrowth(state: ColonizationState,
  candidates: ColonizationAnnualInput['growthCandidates']): ColonizationState | null {
  let next = state;
  for (const candidate of candidates) {
    const planet = next[candidate.planetId];
    if (candidate.kind === 'terminator') {
      const city = planet.terminatorCities[candidate.settlementId];
      const updated = getUpdatedTerminatorCity(next, city, candidate.settlementId,
        candidate.wholeResidents, candidate.fractionalProgress, candidate.capacity,
        candidate.incomingResidents);
      if (!updated) return null;
      next = { ...next, venus: { ...next.venus,
        terminatorCities: { ...next.venus.terminatorCities, [city.id]: updated },
      } };
      continue;
    }
    const settlement = planet.settlements[candidate.settlementId];
    if (!settlement || !Number.isSafeInteger(candidate.wholeResidents) || candidate.wholeResidents < 0
      || !Number.isFinite(candidate.fractionalProgress) || candidate.fractionalProgress < 0
      || candidate.fractionalProgress >= 1) return null;
    const updated = candidate.kind === 'ordinary'
      ? getUpdatedOrdinarySettlement(settlement, candidate.wholeResidents, candidate.fractionalProgress)
      : getUpdatedCloudSettlement(next, settlement, candidate.planetId, candidate.settlementId,
        candidate.wholeResidents, candidate.fractionalProgress, candidate.hardCapacity,
        candidate.incomingResidents);
    if (!updated) return null;
    next = { ...next, [candidate.planetId]: { ...planet,
      settlements: { ...planet.settlements, [settlement.id]: updated },
    } };
  }
  return next;
}

function getUpdatedTerminatorCity(state: ColonizationState, city: TerminatorCityRecord | undefined,
  cityId: string, wholeResidents: number, fractionalProgress: number, capacity: number,
  incomingResidents: number): TerminatorCityRecord | null {
  if (!city || city.id !== cityId || !Number.isSafeInteger(wholeResidents) || wholeResidents < 0
    || !Number.isFinite(fractionalProgress) || fractionalProgress < 0 || fractionalProgress >= 1
    || !Number.isSafeInteger(capacity) || capacity <= 0
    || !Number.isSafeInteger(incomingResidents) || incomingResidents < 0
    || getReservedIncomingResidents(state, 'venus', cityId) !== incomingResidents
    || city.population > capacity || incomingResidents > capacity - city.population) return null;
  const population = city.population + wholeResidents;
  if (!Number.isSafeInteger(population) || population > capacity - incomingResidents) return null;
  return { ...city, population,
    progress: { ...city.progress, naturalGrowth: fractionalProgress } };
}

function getUpdatedOrdinarySettlement(settlement: RegionalOrCloudSettlementRecord | undefined,
  wholeResidents: number, fractionalProgress: number): RegionalOrCloudSettlementRecord | null {
  if (!settlement || settlement.kind !== 'ordinary') return null;
  const result = wholeResidents > 0
    ? allocatePopulationIncrement({ settlement, increment: wholeResidents, fundingConfirmed: true })
    : { status: 'applied' as const, settlement };
  if (result.status !== 'applied') return null;
  return { ...result.settlement, progress: { ...result.settlement.progress, naturalGrowth: fractionalProgress } };
}

function getUpdatedCloudSettlement(state: ColonizationState,
  settlement: RegionalOrCloudSettlementRecord | undefined, planetId: 'mars' | 'venus',
  settlementId: string, wholeResidents: number, fractionalProgress: number,
  hardCapacity: number, incomingResidents: number):
  RegionalOrCloudSettlementRecord | null {
  if (!settlement || settlement.kind !== 'cloud' || planetId !== 'venus'
    || settlement.id !== settlementId || !Number.isSafeInteger(hardCapacity) || hardCapacity <= 0
    || !Number.isSafeInteger(incomingResidents) || incomingResidents < 0
    || getReservedIncomingResidents(state, planetId, settlementId) !== incomingResidents
    || settlement.population > hardCapacity || incomingResidents > hardCapacity - settlement.population) {
    return null;
  }
  const population = settlement.population + wholeResidents;
  if (!Number.isSafeInteger(population) || population > hardCapacity - incomingResidents) return null;
  return { ...settlement, population,
    progress: { ...settlement.progress, naturalGrowth: fractionalProgress } };
}

function isAffordable(payment: Readonly<ResourceStore>,
  available: Readonly<ResourceStore>): boolean {
  return CURRENCIES.every(resource => Number.isSafeInteger(payment[resource])
    && payment[resource] >= 0 && payment[resource] <= available[resource]);
}

function paymentMatchesAvailable(result: Extract<ColonizationAnnualEconomyResult, { status: 'ready' }>,
  available: Readonly<ResourceStore>): boolean {
  return CURRENCIES.every(resource => Number.isSafeInteger(result.remainingResources[resource])
    && result.remainingResources[resource] === available[resource] - result.payment[resource]);
}
