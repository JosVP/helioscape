import type {
  CloudSettlementBuildProject, CloudSettlementOperatingState, ColonizationState, MercuryQueueEntry,
  ResourceStore, SettlementState,
} from '@app/core/models';
import { canAffordResources, subtractResources } from '@app/core/systems/colonization/colonization-economy';

export interface StartCloudSettlementProjectResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly started: boolean;
}

export interface CompleteCloudSettlementComponentResult {
  readonly state: ColonizationState;
  readonly settlementCreated: boolean;
}

export function startCloudSettlementProject(state: ColonizationState, resources: ResourceStore,
  available: Readonly<ResourceStore>, queue: MercuryQueueEntry[], project: CloudSettlementBuildProject,
  entries: readonly MercuryQueueEntry[], totalCost: Readonly<ResourceStore>): StartCloudSettlementProjectResult {
  const venus = state.venus;
  const projects = venus.cloudSettlementProjects ?? {};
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
      cloudSettlementProjects: { ...projects, [project.id]: project } } },
  };
}

export function completeCloudSettlementComponent(state: ColonizationState, projectId: string,
  componentId: string, year: number): CompleteCloudSettlementComponentResult {
  const venus = state.venus;
  const projects = venus.cloudSettlementProjects ?? {};
  const project = projects[projectId];
  if (!project || !project.requiredComponentIds.includes(componentId) ||
      project.completedComponentIds.includes(componentId)) return { state, settlementCreated: false };
  const completed = [...project.completedComponentIds, componentId];
  if (!project.requiredComponentIds.every((id) => completed.includes(id))) {
    return { state: { ...state, venus: { ...venus, cloudSettlementProjects: {
      ...projects, [projectId]: { ...project, completedComponentIds: completed },
    } } }, settlementCreated: false };
  }
  const city: SettlementState = {
    id: project.id, name: project.name, planetId: 'venus', regionId: null, plannedRegionId: null,
    type: 'cloud', foundedYear: year, population: project.settlersCommitted,
    growthAnchorPopulation: project.settlersCommitted, growthAnchorYear: year,
    developmentStage: 'pioneer', completedDevelopmentInvestments: 0,
    investedMercuryResources: project.investedMercuryResources,
    isCapital: Object.values(venus.settlements).length === 0,
    cloudSettlementState: 'natural_buoyancy',
    transitionState: null,
  };
  const { [projectId]: removed, ...remaining } = projects;
  void removed;
  return { state: { ...state, venus: { ...venus, settlements: {
    ...venus.settlements, [city.id]: city }, cloudSettlementProjects: remaining } }, settlementCreated: true };
}

export function updateCloudSettlement(state: ColonizationState, settlementId: string,
  patch: { readonly name?: string; readonly cloudSettlementState?: CloudSettlementOperatingState }): ColonizationState {
  const venus = state.venus;
  const city = venus.settlements[settlementId];
  if (!city) return state;
  return { ...state, venus: { ...venus, settlements: { ...venus.settlements,
    [settlementId]: { ...city, ...patch } } } };
}
