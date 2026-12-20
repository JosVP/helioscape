import type { ColonizationState, PlanetColonizationState } from '../../models/colonization.model';
import type { FundedSettlerAllocation } from '../../models/colonization-settler-pool.model';
import { isPreparedSettlerTarget } from '../../models/colonization-settler.validation';

export function getReservedIncomingResidents(state: ColonizationState,
  planetId: 'mars' | 'venus', settlementId: string, excludedContractId?: string): number | null {
  const allocations = state?.earthSettlerPool?.allocations;
  const planet = state?.[planetId];
  if (!Array.isArray(allocations) || !planet) return null;
  return getReservedIncomingResidentsForPlanet(planet, allocations, settlementId, excludedContractId);
}

export function getReservedIncomingResidentsForPlanet(planet: PlanetColonizationState,
  allocations: readonly FundedSettlerAllocation[], settlementId: string,
  excludedContractId?: string): number | null {
  const transits = planet?.earthSettlerTransits;
  if (!Array.isArray(allocations) || !Array.isArray(transits)) return null;
  let total = 0;
  const add = (residents: number): boolean => {
    const next = total + residents;
    if (!Number.isSafeInteger(residents) || residents <= 0 || !Number.isSafeInteger(next)) return false;
    total = next;
    return true;
  };
  for (const allocation of allocations) {
    if (!allocation || typeof allocation !== 'object'
        || !isPreparedSettlerTarget(allocation.target) || !Number.isSafeInteger(allocation.settlers)
        || allocation.settlers <= 0) return null;
    const target = allocation.target;
    if (allocation.id !== excludedContractId && target.kind === 'existing_settlement'
      && target.planetId === planet.planetId
      && target.settlementId === settlementId && !add(allocation.settlers)) return null;
  }
  for (const transit of transits) {
    if (!transit || typeof transit !== 'object'
        || !isPreparedSettlerTarget(transit.target) || !Number.isSafeInteger(transit.settlers)
        || transit.settlers <= 0 || transit.target.planetId !== planet.planetId) return null;
    const target = transit.target;
    if (transit.allocationId !== excludedContractId && target.kind === 'existing_settlement'
      && target.planetId === planet.planetId
      && target.settlementId === settlementId && !add(transit.settlers)) return null;
  }
  const relocation = planet.planetId === 'venus' ? planet.terminatorRelocation : null;
  if (relocation?.completedYear === null) {
    for (const allocation of relocation.allocations) {
      if (allocation.target.kind !== 'existing_settlement'
        || allocation.target.settlementId !== settlementId) continue;
      const remaining = allocation.residents - allocation.arrived;
      if (remaining > 0 && !add(remaining)) return null;
    }
  }
  return total;
}
