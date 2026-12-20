import type {
  ColonizationState, OrdinarySettlementEnvironment, OrdinarySettlementRecord, ResourceStore,
  VenusSettlementTransitionState, VenusTransitionCapability,
} from '@app/core/models';
import { canAffordResources, subtractResources } from '@app/core/systems/colonization/colonization-economy';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { getCurrentOrdinaryRegionEligibility } from '../../systems/colonization/colonization-current-reach';
import { transportClaims } from '../../systems/colonization/settler-transport-target';

export interface CommitVenusTransitionResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly committed: boolean;
}

export function planVenusTransition(state: ColonizationState, settlementId: string,
  transition: VenusSettlementTransitionState,
  capabilities: readonly VenusTransitionCapability[]): ColonizationState {
  const venus = state.venus;
  const city = venus.settlements[settlementId];
  const current = venus.venusTransitions[settlementId];
  const capability = capabilities.find(item => item.id === transition.capabilityId &&
    item.path === transition.path);
  if (!city || city.kind !== 'cloud' || transition.status !== 'planned' || !capability ||
      !sameResources(capability.cost, transition.cost) || !hasValidDestination(transition) ||
      transition.committedYear !== null || transition.completionYear !== null ||
      transition.completedYear !== null ||
      current?.status === 'completed' || current?.status === 'committed') return state;
  return replaceTransition(state, settlementId, transition);
}

export function commitVenusTransition(state: ColonizationState, resources: ResourceStore,
  available: Readonly<ResourceStore>, settlementId: string,
  transition: VenusSettlementTransitionState, graph: RegionReachGraph | undefined,
  capabilities: readonly VenusTransitionCapability[]): CommitVenusTransitionResult {
  const current = state.venus.venusTransitions[settlementId];
  const city = state.venus.settlements[settlementId];
  const capability = capabilities.find(item => item.id === transition.capabilityId &&
    item.path === transition.path);
  if (!city || city.kind !== 'cloud' || current?.status !== 'planned' ||
      transition.status !== 'committed' || transition.completedYear !== null ||
      current.capabilityId !== transition.capabilityId ||
      current.path !== transition.path ||
      current.destinationRegionId !== transition.destinationRegionId ||
      current.destinationEnvironment !== transition.destinationEnvironment ||
      !sameResources(current.cost, transition.cost) || !capability ||
      !sameResources(capability.cost, transition.cost) || !hasValidDestination(transition) ||
      transition.committedYear === null || transition.completionYear === null ||
      transition.completionYear < transition.committedYear ||
      !canAffordResources(available, transition.cost)) {
    return { state, resources, committed: false };
  }
  if ((transition.path === 'terrestrial' || transition.path === 'marine') &&
      (!graph || transition.destinationRegionId === null ||
        !getCurrentOrdinaryRegionEligibility(graph, state.venus, transition.destinationRegionId,
          settlementId, transportClaims(state, 'venus')).eligible)) {
    return { state, resources, committed: false };
  }
  const committedState = replaceTransition(state, settlementId, transition);
  const next = transition.completionYear === transition.committedYear
    ? completeTransition(committedState, settlementId, transition.committedYear ?? 0)
    : committedState;
  return { state: next, resources: subtractResources(resources, transition.cost), committed: true };
}

export function advanceVenusTransitions(state: ColonizationState, year: number): ColonizationState {
  return Object.entries(state.venus.venusTransitions).reduce((next, [settlementId, transition]) => {
    return transition?.status === 'committed' && transition.completionYear !== null &&
      transition.completionYear <= year ? completeTransition(next, settlementId,
        transition.completionYear) : next;
  }, state);
}

function completeTransition(state: ColonizationState, settlementId: string,
  year: number): ColonizationState {
  const venus = state.venus;
  const city = venus.settlements[settlementId];
  const transition = venus.venusTransitions[settlementId];
  if (!city || city.kind !== 'cloud' || !transition || transition.status !== 'committed') return state;
  const completed: VenusSettlementTransitionState = { ...transition, status: 'completed',
    completedYear: year };
  if (transition.path === 'remain_aloft') {
    return replaceTransition({ ...state, venus: { ...venus,
      cloudSettlementOperatingStates: { ...venus.cloudSettlementOperatingStates,
        [settlementId]: 'active_lift' } } }, settlementId, completed);
  }
  const regionId = transition.destinationRegionId;
  const environment = transition.destinationEnvironment;
  if (regionId === null || environment === null) return state;
  const ordinary: OrdinarySettlementRecord = { kind: 'ordinary', id: city.id, name: city.name,
    planetId: 'venus', population: city.population, progress: city.progress, regionId, environment,
    primaryFocus: city.primaryFocus, foundedYear: city.foundedYear, secondaryFocus: null };
  if (environment === 'underwater' && ordinary.primaryFocus === 'mining') return state;
  const { [settlementId]: cloudState, ...cloudSettlementOperatingStates } =
    venus.cloudSettlementOperatingStates;
  void cloudState;
  return replaceTransition({ ...state, venus: { ...venus,
    settlements: { ...venus.settlements, [settlementId]: ordinary },
    cloudSettlementOperatingStates } }, settlementId, completed);
}

function replaceTransition(state: ColonizationState, settlementId: string,
  transition: VenusSettlementTransitionState): ColonizationState {
  return { ...state, venus: { ...state.venus, venusTransitions: {
    ...state.venus.venusTransitions, [settlementId]: transition,
  } } };
}

function hasValidDestination(transition: VenusSettlementTransitionState): boolean {
  if (transition.path === 'remain_aloft') {
    return transition.destinationRegionId === null && transition.destinationEnvironment === null;
  }
  if (transition.destinationRegionId === null || transition.destinationEnvironment === null) return false;
  return transition.path === 'terrestrial'
    ? transition.destinationEnvironment === 'surface' || transition.destinationEnvironment === 'coastal'
    : transition.destinationEnvironment === 'coastal' || transition.destinationEnvironment === 'underwater';
}

function sameResources(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals &&
    left.polarVolatiles === right.polarVolatiles;
}
