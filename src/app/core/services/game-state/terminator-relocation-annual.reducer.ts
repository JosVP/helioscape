import type {
  ColonizationState, RegionalOrCloudSettlementRecord, TerminatorRelocationAllocation,
} from '@app/core/models';
import type { OrdinaryFoundingSettlerTarget, PreparedSettlerTarget } from '../../models/colonization-settler.model';
import { allocatePopulationIncrement } from '../../systems/colonization/colonization-secondary-focus';
import { getSettlerTargetIdentity } from '../../models/colonization-settler.validation';
import { isTerminatorRelocationPlan } from '../../models/colonization-terminator-relocation.validation';
import { getTerminatorRelocationDue } from '../../systems/colonization/terminator-relocation-schedule';
import { createFoundingSupportCandidate } from '../../systems/colonization/colonization-founding-support';

export function applyTerminatorRelocationArrivals(state: ColonizationState, year: number): ColonizationState | null {
  const plan = state.venus.terminatorRelocation;
  if (plan === null || plan.completedYear !== null) return state;
  if (!isTerminatorRelocationPlan(plan)) return null;
  const city = state.venus.terminatorCities[plan.cityId];
  const due = getTerminatorRelocationDue(plan, year);
  if (!city || due.status !== 'ready' || city.population !== due.remaining) return null;
  if (due.due.length === 0) return state;
  let arrivedThisYear = 0;
  let settlements = state.venus.settlements;
  let capitalSettlementId = state.venus.capitalSettlementId;
  const allocations: TerminatorRelocationAllocation[] = [];
  for (const allocation of plan.allocations) {
    const arrival = due.due.find(item =>
      getSettlerTargetIdentity(item.target) === getSettlerTargetIdentity(allocation.target));
    if (!arrival) {
      allocations.push(allocation);
      continue;
    }
    arrivedThisYear += arrival.residents;
    if (!Number.isSafeInteger(arrivedThisYear)) return null;
    const updatedSettlements = applyArrival(state, settlements, arrival.target, arrival.residents, year);
    if (!updatedSettlements) return null;
    settlements = updatedSettlements;
    if (capitalSettlementId === null && arrival.target.kind === 'ordinary_founding') {
      capitalSettlementId = arrival.target.settlementId;
    }
    allocations.push({ ...allocation, arrived: allocation.arrived + arrival.residents });
  }
  if (arrivedThisYear > city.population) return null;
  const nextPlan = {
    ...plan,
    allocations,
    completedYear: due.completeAfterArrival ? year : null,
  };
  const cities = { ...state.venus.terminatorCities };
  if (due.completeAfterArrival) delete cities[city.id];
  else cities[city.id] = { ...city, population: city.population - arrivedThisYear };
  return { ...state, venus: { ...state.venus, settlements, capitalSettlementId,
    terminatorCities: cities, terminatorRelocation: nextPlan } };
}

function applyArrival(
  state: ColonizationState,
  settlements: ColonizationState['venus']['settlements'],
  target: PreparedSettlerTarget,
  residents: number,
  year: number,
): ColonizationState['venus']['settlements'] | null {
  if (!Number.isSafeInteger(residents) || residents <= 0) return null;
  const existing = settlements[target.settlementId];
  if (target.kind === 'ordinary_founding' && !existing) {
    const planet = state.venus;
    if (Object.values(settlements).some(item => item.kind === 'ordinary' && item.regionId === target.regionId)
      || Object.hasOwn(planet.terminatorCities, target.settlementId)
      || Object.hasOwn(planet.researchOutposts, target.settlementId)
      || Object.hasOwn(planet.researchOutpostProjects, target.projectId)
      || Object.hasOwn(planet.cloudSettlementProjects, target.projectId)
      || planet.commitments.some(item => item.id === target.projectId || item.settlementId === target.settlementId)) {
      return null;
    }
    const created = createFoundingSupportCandidate({
      id: target.settlementId, name: target.settlementName, planetId: 'venus',
      regionId: target.regionId, environment: target.environment, primaryFocus: target.primaryFocus,
      population: residents, foundedYear: year,
    });
    return { ...settlements, [created.id]: created };
  }
  if (!existing || target.kind === 'ordinary_founding' && !matchesFoundingTarget(existing, target)) return null;
  if (!Number.isSafeInteger(existing.population + residents)) return null;
  if (existing.kind === 'cloud') {
    return { ...settlements, [existing.id]: { ...existing, population: existing.population + residents } };
  }
  const increment = allocatePopulationIncrement({ settlement: existing, increment: residents, fundingConfirmed: true });
  return increment.status === 'applied' ? { ...settlements, [existing.id]: increment.settlement } : null;
}

function matchesFoundingTarget(
  settlement: RegionalOrCloudSettlementRecord,
  target: OrdinaryFoundingSettlerTarget,
): boolean {
  return settlement.kind === 'ordinary' && settlement.planetId === 'venus'
    && settlement.id === target.settlementId && settlement.name === target.settlementName
    && settlement.regionId === target.regionId && settlement.environment === target.environment
    && settlement.primaryFocus === target.primaryFocus;
}
