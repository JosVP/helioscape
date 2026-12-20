import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import type { ColonizationState, PlanetColonizationState } from '../../models/colonization.model';
import type { TerminatorAnnualGrowthCandidate } from '../../models/colonization-annual-economy.model';
import { getPreparedTerminatorCapacity } from './colonization-prepared-terminator-capacity';
import { getReservedIncomingResidents } from './colonization-cloud-growth-reservations';
import { getTerminatorAnnualGrowthCandidate } from './colonization-annual-growth-input';

export function getTerminatorAnnualGrowthCandidates(
  state: ColonizationState,
  planet: PlanetColonizationState,
  contracts: ColonizationContractDefinitions,
): readonly TerminatorAnnualGrowthCandidate[] | null {
  if (planet.terminatorRelocation?.completedYear === null) return [];
  const cities = Object.values(planet.terminatorCities);
  if (cities.length === 0) return [];
  if (planet.planetId !== 'venus') return null;
  const definition = contracts.terminator?.definition ?? null;
  const candidates: TerminatorAnnualGrowthCandidate[] = [];
  for (const city of cities) {
    const capacity = getPreparedTerminatorCapacity({ definition, city, pendingExpansions: [] });
    const incomingResidents = getReservedIncomingResidents(state, 'venus', city.id);
    if (capacity.status !== 'ready' || incomingResidents === null) return null;
    const candidate = getTerminatorAnnualGrowthCandidate(city, capacity.value, incomingResidents,
      contracts.naturalGrowth);
    if (!candidate) return null;
    candidates.push(candidate);
  }
  return candidates;
}
