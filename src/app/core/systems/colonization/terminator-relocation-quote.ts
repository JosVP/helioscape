import type { ResourceStore } from '../../models/mercury-state.model';
import type {
  TerminatorRelocationAllocation,
} from '../../models/colonization-terminator-relocation.model';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import type { FundedCommandContext } from '../../services/game-state/colonization-funded-command';
import { getPreparedTerminatorCapacity } from './colonization-prepared-terminator-capacity';
import { getSettlerTargetIdentity, isPreparedSettlerTarget } from '../../models/colonization-settler.validation';
import { isTerminatorRelocationAllocation } from '../../models/colonization-terminator-relocation.validation';
import { quoteTransport } from './settler-transport-target';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const ZERO_COST: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

export function getTerminatorRelocationAllocationQuote(context: FundedCommandContext,
  target: PreparedSettlerTarget, residents: number): Readonly<ResourceStore> | null {
  const city = getRelocatableCity(context, null);
  if (!city || !isPreparedSettlerTarget(target) || target.kind === 'existing_settlement'
    && target.settlementId === city.id) return null;
  return quoteTransport(context, target, residents, undefined, true);
}

export function getTerminatorRelocationQuote(context: FundedCommandContext,
  cityId: string, allocations: readonly TerminatorRelocationAllocation[]): Readonly<ResourceStore> | null {
  const city = getRelocatableCity(context, cityId);
  if (!city || !Array.isArray(allocations) || allocations.length === 0) return null;
  const identities = new Set<string>();
  const settlementIds = new Set<string>();
  const regions = new Set<string>();
  const projectIds = new Set<string>();
  const names = new Set<string>();
  const venus = context.state.venus;
  const existingIds = new Set([
    ...Object.keys(venus.settlements), ...Object.keys(venus.terminatorCities),
    ...Object.keys(venus.terminatorProjects), ...Object.keys(venus.researchOutposts),
    ...Object.keys(venus.researchOutpostProjects), ...Object.keys(venus.cloudSettlementProjects),
    ...venus.commitments.flatMap(item => [item.id, item.settlementId]),
  ]);
  const existingNames = new Set([
    ...Object.values(venus.settlements).map(item => item.name),
    ...Object.values(venus.terminatorCities).map(item => item.name),
    ...Object.values(venus.researchOutposts).map(item => item.name),
    ...Object.values(venus.cloudSettlementProjects).map(item => item.name),
    ...venus.commitments.flatMap(item => item.kind === 'founding' ? [item.settlementName] : []),
  ]);
  let residents = 0;
  let fullCost: ResourceStore = { ...ZERO_COST };
  for (const allocation of allocations) {
    if (!isTerminatorRelocationAllocation(allocation) || allocation.arrived !== 0) return null;
    const target = allocation.target;
    const identity = getSettlerTargetIdentity(target);
    if (identities.has(identity) || settlementIds.has(target.settlementId)) return null;
    identities.add(identity);
    settlementIds.add(target.settlementId);
    if (target.kind === 'ordinary_founding') {
      if (regions.has(target.regionId) || target.projectId === target.settlementId
        || existingIds.has(target.projectId) || existingIds.has(target.settlementId)
        || projectIds.has(target.projectId) || names.has(target.settlementName)
        || existingNames.has(target.settlementName)) return null;
      regions.add(target.regionId);
      projectIds.add(target.projectId);
      names.add(target.settlementName);
    }
    residents += allocation.residents;
    if (!Number.isSafeInteger(residents)) return null;
    const quote = quoteTransport(context, target, allocation.residents, undefined, true);
    if (!quote) return null;
    const nextCost = addResources(fullCost, quote);
    if (!nextCost) return null;
    fullCost = nextCost;
  }
  if (residents !== city.population) return null;
  return {
    commonOre: halfRoundedUp(fullCost.commonOre),
    rareMetals: halfRoundedUp(fullCost.rareMetals),
    polarVolatiles: halfRoundedUp(fullCost.polarVolatiles),
  };
}

function getRelocatableCity(context: FundedCommandContext, cityId: string | null) {
  const venus = context.state.venus;
  const cities = Object.values(venus.terminatorCities);
  if (cities.length !== 1 || venus.terminatorRelocation !== null
    || cityId !== null && cities[0]?.id !== cityId) return null;
  const city = cities[0];
  if (!city || city.population <= 0) return null;
  const contracts = context.data.getColonizationContractDefinitions();
  const capacity = getPreparedTerminatorCapacity({
    definition: contracts.terminator?.definition ?? null, city, pendingExpansions: [],
  });
  if (capacity.status !== 'ready' || city.population > capacity.value) return null;
  const projectOwners = Object.values(venus.terminatorProjects).filter(project =>
    project.kind === 'terminator_commission' && project.cityId === city.id
      && project.completedYear === city.commissionedYear && project.name === city.name
      && project.routeId === city.routeId);
  if (projectOwners.length !== 1) return null;
  const hasIncomingResidents = [
    ...context.state.earthSettlerPool.allocations.map(item => item.target),
    ...venus.earthSettlerTransits.map(item => item.target),
  ].some(target => target.kind === 'existing_settlement' && target.settlementId === city.id);
  return hasIncomingResidents ? null : city;
}

function addResources(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): ResourceStore | null {
  const sum = {
    commonOre: left.commonOre + right.commonOre,
    rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles,
  };
  return RESOURCES.every(resource => Number.isSafeInteger(sum[resource])) ? sum : null;
}

function halfRoundedUp(value: number): number {
  return Math.ceil(value / 2);
}
