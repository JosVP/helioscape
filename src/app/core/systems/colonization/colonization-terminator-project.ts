import type {
  ColonizationState, TerminatorCityRecord, TerminatorConstructionProject,
} from '../../models';
import { isTerminatorProjectDefinition } from '../../models/colonization-special-project.validation';
import { isTerminatorConstructionProject } from '../../models/colonization-terminator-construction.validation';
import type {
  TerminatorBaseProjectRequirement, TerminatorProjectDefinition,
} from '../../models/colonization-special-project.model';
import { addColonizationResources } from './colonization-resources';
import { createTerminatorPropulsionState, randomForTerminatorIdentity } from './terminator-propulsion.reducer';

export interface CompleteTerminatorComponentResult {
  readonly state: ColonizationState;
  readonly accepted: boolean;
  readonly cityCreated: boolean;
}

export function getTerminatorBaseProjectRequirement(value: unknown): TerminatorBaseProjectRequirement | null {
  if (!isTerminatorProjectDefinition(value)) return null;
  return value.basePackages.reduce((total, projectPackage) => ({
    mercuryCost: addColonizationResources(total.mercuryCost, projectPackage.mercuryCost),
    fabricationYears: total.fabricationYears + projectPackage.durationYears,
  }), {
    mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    fabricationYears: 0,
  });
}

export function completeTerminatorConstructionComponent(state: ColonizationState,
  projectId: string, componentId: string, completedYear: number,
  definition: TerminatorProjectDefinition | undefined): CompleteTerminatorComponentResult {
  const venus = state.venus;
  const project = venus.terminatorProjects[projectId];
  if (!project || !isTerminatorProjectDefinition(definition) ||
      !isTerminatorConstructionProject(project, definition) || project.completedYear !== null ||
      !Number.isSafeInteger(completedYear) || completedYear < project.startedYear ||
      !project.requiredComponentIds.includes(componentId) ||
      project.completedComponentIds.includes(componentId)) {
    return { state, accepted: false, cityCreated: false };
  }
  const completedComponentIds = [...project.completedComponentIds, componentId];
  const completed = completedComponentIds.length === project.requiredComponentIds.length;
  let cities = venus.terminatorCities;
  let cityCreated = false;
  if (completed) {
    if (project.kind === 'terminator_commission') {
      if (Object.keys(cities).length > 0 || Object.hasOwn(venus.settlements, project.cityId)
        || Object.hasOwn(cities, project.cityId)) return { state, accepted: false, cityCreated: false };
      const city: TerminatorCityRecord = {
        kind: 'terminator', id: project.cityId, name: project.name, planetId: 'venus',
        routeId: project.routeId, commissionedYear: completedYear, expansionModules: 0,
        propulsion: createTerminatorPropulsionState(completedYear,
          randomForTerminatorIdentity(project.cityId)),
        population: 0,
        progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      };
      cities = { ...cities, [city.id]: city };
      cityCreated = true;
    } else {
      const city = cities[project.cityId];
      if (!city || city.expansionModules >= definition.maximumExpansionModules) {
        return { state, accepted: false, cityCreated: false };
      }
      cities = { ...cities, [city.id]: { ...city, expansionModules: city.expansionModules + 1 } };
    }
  }
  const updatedProject: TerminatorConstructionProject = {
    ...project, completedComponentIds, completedYear: completed ? completedYear : null,
  };
  return {
    state: { ...state, venus: { ...venus, terminatorCities: cities,
      terminatorProjects: { ...venus.terminatorProjects, [projectId]: updatedProject } } },
    accepted: true,
    cityCreated,
  };
}
