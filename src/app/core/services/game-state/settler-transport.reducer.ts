import type { ColonizationState, ResourceStore } from '@app/core/models';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import type { FundedCommandContext } from './colonization-funded-command';
import { isPreparedSettlerTarget } from '../../models/colonization-settler.validation';
import { isContractId } from '../../models/colonization-contract-validation';
import { quoteTransport } from '../../systems/colonization/settler-transport-target';
import { canAffordResources, subtractResources } from '../../systems/colonization/colonization-economy';
import { isResearchOutpostIdentityReserved } from '../../models/colonization-outpost-world';

export interface TransportMutation {
  readonly applied: boolean;
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
}

export function reserveTransport(context: FundedCommandContext, id: string, target: PreparedSettlerTarget,
  settlers: number, expected: Readonly<ResourceStore>): TransportMutation {
  const { state, resources } = context;
  const allocations = state.earthSettlerPool.allocations;
  const previous = allocations.find(item => item.id === id);
  if (!isContractId(id) || isResearchOutpostIdentityReserved(state, id)
    || isResearchOutpostIdentityReserved(state, `settler-flight:${id}`) || !isPreparedSettlerTarget(target) ||
    (previous && (previous.target.kind === 'cloud_project' || target.kind === 'cloud_project')) ||
    (['mars', 'venus'] as const).some(planet =>
      state[planet].earthSettlerTransits.some(flight => flight.allocationId === id))) return unchanged(context);
  const quote = quoteTransport(context, target, settlers, id);
  if (!quote || !sameCost(quote, expected)) return unchanged(context);
  const oldCost = previous?.reservedCost ?? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
  const available = { commonOre: context.available.commonOre + oldCost.commonOre,
    rareMetals: context.available.rareMetals + oldCost.rareMetals,
    polarVolatiles: context.available.polarVolatiles + oldCost.polarVolatiles };
  const total = state.earthSettlerPool.availableSettlers + (previous?.settlers ?? 0);
  if (!Number.isSafeInteger(total) || settlers > total || !canAffordResources(available, quote)) return unchanged(context);
  const allocation = { id, target: structuredClone(target), settlers, reservedCost: { ...quote },
    createdYear: previous?.createdYear ?? context.year };
  return { applied: true, resources, state: { ...state, earthSettlerPool: { ...state.earthSettlerPool,
    availableSettlers: total - settlers, allocations: [...allocations.filter(item => item.id !== id), allocation] } } };
}

export function cancelTransport(context: FundedCommandContext, id: string): TransportMutation {
  const { state, resources } = context;
  const pool = state.earthSettlerPool;
  const allocation = pool.allocations.find(item => item.id === id);
  if (!allocation || allocation.target.kind === 'cloud_project' ||
      !Number.isSafeInteger(pool.availableSettlers + allocation.settlers)) return unchanged(context);
  return { applied: true, resources, state: { ...state, earthSettlerPool: { ...pool,
    availableSettlers: pool.availableSettlers + allocation.settlers,
    allocations: pool.allocations.filter(item => item.id !== id) } } };
}

export function launchTransport(context: FundedCommandContext, id: string, year: number,
  mode: 'chemical' | 'fusion'): TransportMutation {
  const { state, resources } = context;
  const allocation = state.earthSettlerPool.allocations.find(item => item.id === id);
  if (!allocation || year < allocation.createdYear) return unchanged(context);
  if (allocation.target.kind === 'cloud_project') {
    const project = state.venus.cloudSettlementProjects[allocation.target.projectId];
    if (!project || project.requiredComponentIds.length === 0 ||
        !project.requiredComponentIds.every(componentId =>
          project.completedComponentIds.includes(componentId))) return unchanged(context);
  }
  const cost = quoteTransport(context, allocation.target, allocation.settlers, id);
  if (!cost || !canAffordResources(allocation.reservedCost, cost)) return unchanged(context);
  const route = context.data.getColonizationShared().earthSettlerRoutes.find(item =>
    item.destinationPlanetId === allocation.target.planetId);
  const duration = mode === 'fusion' ? route?.fusionTransitYears : route?.chemicalTransitYears;
  if (duration === undefined || !Number.isFinite(year + duration) || duration <= 0 ||
      !canAffordResources(resources, cost)) return unchanged(context);
  const planet = state[allocation.target.planetId];
  const flight = { id: `settler-flight:${id}`, allocationId: id, target: allocation.target,
    settlers: allocation.settlers, paidCost: cost, launchedYear: year,
    arrivalYear: year + duration, propulsionMode: mode };
  if (isResearchOutpostIdentityReserved(state, flight.id)) return unchanged(context);
  return { applied: true, resources: subtractResources(resources, cost),
    state: { ...state, earthSettlerPool: { ...state.earthSettlerPool,
      allocations: state.earthSettlerPool.allocations.filter(item => item.id !== id) },
      [planet.planetId]: { ...planet, earthSettlerTransits: [...planet.earthSettlerTransits, flight] } } };
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return !!right && left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function unchanged(context: FundedCommandContext): TransportMutation {
  return { applied: false, state: context.state, resources: context.resources };
}
