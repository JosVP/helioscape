import type { PlanetColonizationState } from './colonization.model';
import type { ColonizationPlanetId } from './colonization.model';
import { getSettlerTargetIdentity, isPreparedSettlerTarget } from './colonization-settler.validation';
import { isTerminatorRelocationPlan } from './colonization-terminator-relocation.validation';
import { isSettlementFocusPermitted } from './colonization-focus.validation';
import type { ColonizationContractDefinitions } from './colonization-contract-definitions.model';

export interface TerminatorRelocationReferenceClaims {
  readonly regionIds: readonly string[];
  readonly reservedIds: readonly string[];
}

export function getTerminatorRelocationReferenceClaims(
  planetId: ColonizationPlanetId,
  planet: PlanetColonizationState,
  knownRegionIds: ReadonlySet<string>,
  focuses: ColonizationContractDefinitions['focuses'],
): TerminatorRelocationReferenceClaims | null {
  const plan = planet.terminatorRelocation;
  if (plan === null) return { regionIds: [], reservedIds: [] };
  if (planetId !== 'venus' || !isTerminatorRelocationPlan(plan)) return null;
  const existingIds = [
    ...Object.keys(planet.settlements), ...Object.keys(planet.terminatorCities),
    ...Object.keys(planet.terminatorProjects), ...Object.keys(planet.researchOutposts),
    ...Object.keys(planet.researchOutpostProjects), ...Object.keys(planet.cloudSettlementProjects),
    ...planet.commitments.flatMap(item => [item.id, item.settlementId]),
  ];
  if (existingIds.includes(plan.id)) return null;
  const city = planet.terminatorCities[plan.cityId];
  const arrivedTotal = plan.allocations.reduce((total, item) => total + item.arrived, 0);
  if (!Number.isSafeInteger(arrivedTotal)) return null;
  if (plan.completedYear === null
    ? !city || city.population !== plan.sourcePopulation - arrivedTotal
    : city !== undefined || arrivedTotal !== plan.sourcePopulation) return null;
  const targets = new Set<string>();
  const settlements = new Set<string>();
  const regions: string[] = [];
  const reservations = new Set<string>([plan.id]);
  for (const allocation of plan.allocations) {
    const target = allocation.target;
    if (!isPreparedSettlerTarget(target) || target.planetId !== 'venus'
      || target.kind === 'existing_settlement' && target.settlementId === plan.cityId) return null;
    const identity = getSettlerTargetIdentity(target);
    if (targets.has(identity) || settlements.has(target.settlementId)) return null;
    targets.add(identity);
    settlements.add(target.settlementId);
    if (target.kind !== 'ordinary_founding') {
      if (!Object.hasOwn(planet.settlements, target.settlementId)) return null;
      continue;
    }
    const focus = focuses.find(item => item.id === target.primaryFocus);
    if (!knownRegionIds.has(target.regionId) || target.projectId === target.settlementId
      || !focus || !isSettlementFocusPermitted(focus, 'venus', target.environment)) return null;
    const founded = planet.settlements[target.settlementId];
    if (target.projectId === plan.id || existingIds.includes(target.projectId)) return null;
    reservations.add(target.projectId);
    if (allocation.arrived > 0) {
      if (!founded || founded.kind !== 'ordinary' || founded.regionId !== target.regionId
        || founded.name !== target.settlementName || founded.environment !== target.environment
        || founded.primaryFocus !== target.primaryFocus) return null;
    } else {
      if (founded || Object.hasOwn(planet.terminatorCities, target.settlementId)
        || Object.hasOwn(planet.researchOutposts, target.settlementId)
        || Object.hasOwn(planet.cloudSettlementProjects, target.projectId)
        || planet.commitments.some(item => item.id === target.projectId
          || item.settlementId === target.settlementId)) return null;
      regions.push(target.regionId);
      reservations.add(target.settlementId);
    }
  }
  return { regionIds: regions, reservedIds: [...reservations] };
}
