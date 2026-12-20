import type { EarthSettlerTransit, PlanetColonizationState, RegionalOrCloudSettlementRecord } from '@app/core/models';
import type { CloudSettlementBuildProject } from '@app/core/models/colonization-cloud-settlement.model';

/** Commission only after all real component arrivals and the owned passenger flight are present. */
export function commissionVenusCloudProject(state: PlanetColonizationState, projectId: string,
  year: number): { readonly state: PlanetColonizationState; readonly created: boolean } {
  const project = state.cloudSettlementProjects[projectId];
  if (!project || !Number.isFinite(year) || year < project.startedYear ||
      !project.requiredComponentIds.every(id => project.completedComponentIds.includes(id))) {
    return { state, created: false };
  }
  const flights = state.earthSettlerTransits.filter(flight => isOwnedCloudProjectFlight(flight, project));
  const arrived = flights.filter(flight => flight.arrivalYear <= year);
  if (flights.length !== 1 || arrived.length !== 1 ||
      arrived[0]?.settlers !== project.settlersCommitted) return { state, created: false };
  const flight = arrived[0];
  if (!flight || Object.hasOwn(state.settlements, project.id) ||
      state.fundedSupportCohorts.some(item => item.id === `support:transport:${flight.id}`)) {
    return { state, created: false };
  }
  const city: RegionalOrCloudSettlementRecord = {
    id: project.id, name: project.name, planetId: 'venus', kind: 'cloud',
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    siteId: project.siteId, primaryFocus: project.primaryFocus,
    foundedYear: year, population: project.settlersCommitted,
  };
  const { [projectId]: removed, ...projects } = state.cloudSettlementProjects;
  void removed;
  return { state: { ...state, settlements: { ...state.settlements, [city.id]: city },
    capitalSettlementId: state.capitalSettlementId ?? city.id,
    cloudSettlementOperatingStates: { ...state.cloudSettlementOperatingStates,
      [city.id]: 'natural_buoyancy' },
    cloudSettlementProjects: projects,
    earthSettlerTransits: state.earthSettlerTransits.filter(item => item.id !== flight.id),
    fundedSupportCohorts: [...state.fundedSupportCohorts, { id: `support:transport:${flight.id}`,
      settlementId: city.id, source: 'founding', arrivalYear: year, residentCount: flight.settlers }],
  }, created: true };
}

function isOwnedCloudProjectFlight(flight: EarthSettlerTransit,
  project: CloudSettlementBuildProject): boolean {
  const target = flight.target;
  return target.kind === 'cloud_project' && target.planetId === 'venus' &&
    target.projectId === project.id && target.settlementId === project.id &&
    target.name === project.name && target.siteId === project.siteId &&
    target.primaryFocus === project.primaryFocus &&
    target.investmentPresetId === project.investmentPresetId &&
    flight.settlers === project.settlersCommitted;
}
