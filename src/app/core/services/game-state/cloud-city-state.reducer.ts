import type {
  CloudCityBuildProject, CloudCityOperatingState, ColonizationState, MercuryQueueEntry,
  ResourceStore, SettlementState,
} from '@app/core/models';
import { canAffordResources, subtractResources } from '@app/core/systems/colonization/colonization-economy';

export interface StartCloudCityProjectResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly started: boolean;
}

export interface CompleteCloudCityComponentResult {
  readonly state: ColonizationState;
  readonly cityCreated: boolean;
}

export function startCloudCityProject(state: ColonizationState, resources: ResourceStore,
  available: Readonly<ResourceStore>, queue: MercuryQueueEntry[], project: CloudCityBuildProject,
  entries: readonly MercuryQueueEntry[], totalCost: Readonly<ResourceStore>): StartCloudCityProjectResult {
  const venus = state.venus;
  const projects = venus.cloudCityProjects ?? {};
  if (projects[project.id] || venus.settlements[project.id] ||
      project.settlersCommitted > venus.availableSettlers ||
      !canAffordResources(available, totalCost)) {
    return { state, resources, queue, started: false };
  }
  return {
    started: true,
    resources: subtractResources(resources, totalCost),
    queue: [...queue, ...entries],
    state: { ...state, venus: { ...venus,
      availableSettlers: venus.availableSettlers - project.settlersCommitted,
      cloudCityProjects: { ...projects, [project.id]: project } } },
  };
}

export function completeCloudCityComponent(state: ColonizationState, projectId: string,
  componentId: string, year: number): CompleteCloudCityComponentResult {
  const venus = state.venus;
  const projects = venus.cloudCityProjects ?? {};
  const project = projects[projectId];
  if (!project || !project.requiredComponentIds.includes(componentId) ||
      project.completedComponentIds.includes(componentId)) return { state, cityCreated: false };
  const completed = [...project.completedComponentIds, componentId];
  if (!project.requiredComponentIds.every((id) => completed.includes(id))) {
    return { state: { ...state, venus: { ...venus, cloudCityProjects: {
      ...projects, [projectId]: { ...project, completedComponentIds: completed },
    } } }, cityCreated: false };
  }
  const city: SettlementState = {
    id: project.id, name: project.name, planetId: 'venus', regionId: null, plannedRegionId: null,
    type: 'cloud', foundedYear: year, population: project.settlersCommitted,
    growthAnchorPopulation: project.settlersCommitted, growthAnchorYear: year,
    developmentStage: 'pioneer', completedDevelopmentInvestments: 0,
    investedMercuryResources: project.investedMercuryResources,
    identityTags: Object.values(venus.settlements).length === 0
      ? ['first_cloud_city', 'atmospheric_pioneer', 'historic_capital']
      : ['atmospheric_pioneer'],
    isCapital: Object.values(venus.settlements).length === 0,
    cloudCityState: 'natural_buoyancy',
    transitionState: null,
  };
  const { [projectId]: removed, ...remaining } = projects;
  void removed;
  return { state: { ...state, venus: { ...venus, settlements: {
    ...venus.settlements, [city.id]: city }, cloudCityProjects: remaining } }, cityCreated: true };
}

export function updateCloudCity(state: ColonizationState, settlementId: string,
  patch: { readonly name?: string; readonly cloudCityState?: CloudCityOperatingState }): ColonizationState {
  const venus = state.venus;
  const city = venus.settlements[settlementId];
  if (!city) return state;
  return { ...state, venus: { ...venus, settlements: { ...venus.settlements,
    [settlementId]: { ...city, ...patch } } } };
}
