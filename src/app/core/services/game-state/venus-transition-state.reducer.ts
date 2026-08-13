import type {
  ColonizationState, ResourceStore, SettlementState, VenusSettlementTransitionState,
} from '@app/core/models';
import { canAffordResources, subtractResources } from '@app/core/systems/colonization/colonization-economy';

export interface CommitVenusTransitionResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly committed: boolean;
}

export function planVenusTransition(state: ColonizationState, settlementId: string,
  transition: VenusSettlementTransitionState): ColonizationState {
  const venus = state.venus;
  const city = venus.settlements[settlementId];
  if (!city || city.transitionState?.status === 'completed' ||
      city.transitionState?.status === 'committed') return state;
  return replaceCity(state, { ...city, plannedRegionId: transition.destinationRegionId,
    transitionState: transition });
}

export function commitVenusTransition(state: ColonizationState, resources: ResourceStore,
  available: Readonly<ResourceStore>, settlementId: string,
  transition: VenusSettlementTransitionState): CommitVenusTransitionResult {
  const city = state.venus.settlements[settlementId];
  if (!city || city.transitionState?.status !== 'planned' ||
      city.transitionState.capabilityId !== transition.capabilityId ||
      city.plannedRegionId !== transition.destinationRegionId ||
      !canAffordResources(available, transition.cost)) {
    return { state, resources, committed: false };
  }
  const committedState = replaceCity(state, { ...city, transitionState: transition });
  const next = transition.completionYear === transition.committedYear
    ? completeTransition(committedState, settlementId, transition.committedYear ?? 0)
    : committedState;
  return { state: next, resources: subtractResources(resources, transition.cost), committed: true };
}

export function advanceVenusTransitions(state: ColonizationState, year: number): ColonizationState {
  return Object.values(state.venus.settlements).reduce((next, city) => {
    const transition = city.transitionState;
    return transition?.status === 'committed' && transition.completionYear !== null &&
      transition.completionYear <= year ? completeTransition(next, city.id, year) : next;
  }, state);
}

function completeTransition(state: ColonizationState, settlementId: string,
  year: number): ColonizationState {
  const city = state.venus.settlements[settlementId];
  const transition = city?.transitionState;
  if (!city || !transition || transition.status !== 'committed') return state;
  const type = transition.path === 'terrestrial' ? 'surface'
    : transition.path === 'marine' ? 'marine'
    : transition.path === 'terminator' ? 'terminator' : 'cloud';
  const cloudCityState = transition.path === 'marine' ? 'submerged'
    : transition.path === 'remain_aloft' ? 'active_lift' : 'grounded';
  const regionId = transition.path === 'terrestrial' || transition.path === 'marine'
    ? transition.destinationRegionId : null;
  const completed: VenusSettlementTransitionState = { ...transition, status: 'completed',
    completedYear: year };
  return replaceCity(state, { ...city, type, regionId, plannedRegionId: null, cloudCityState,
    transitionState: completed, identityTags: addHistory(city.identityTags, transition.path) });
}

function replaceCity(state: ColonizationState, city: SettlementState): ColonizationState {
  return { ...state, venus: { ...state.venus, settlements: {
    ...state.venus.settlements, [city.id]: city,
  } } };
}

function addHistory(tags: readonly string[], path: VenusSettlementTransitionState['path']): string[] {
  const tag = `transition_${path}`;
  return tags.includes(tag) ? [...tags] : [...tags, tag];
}
