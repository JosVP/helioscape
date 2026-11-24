import type { PreparedCloudArrivalQuery, PreparedCloudBuildProject,
  PreparedCloudComponentArrival } from './colonization-prepared-cloud-build.model';
import { normalizeSettlementName } from '../systems/colonization/settlement-name';

/** Different delivery IDs can repeat only the EXACT component fact. Reject ambiguous dates
 * rather than retroactively choosing an earlier delivery or depending on processing order. */
export function hasSameCloudComponentFact(left: PreparedCloudComponentArrival, right: PreparedCloudComponentArrival): boolean {
  return left.projectId === right.projectId && left.planetId === right.planetId
    && left.componentId === right.componentId && left.launchedYear === right.launchedYear
    && left.arrivalYear === right.arrivalYear;
}

export function getCloudRequiredArrivalYear(project: PreparedCloudBuildProject,
  arrivals: readonly PreparedCloudComponentArrival[]): number | null {
  const required = project.requiredComponentIds.map(id => arrivals.find(arrival =>
    arrival.projectId === project.target.projectId && arrival.componentId === id));
  if (required.some(arrival => arrival === undefined)) return null;
  return Math.max(...required.map(arrival => arrival?.arrivalYear ?? 0));
}

/** Entire state AND incoming fact validated before duplicate no-op or missing dependency gates. */
export function hasCoherentCloudCompletionBook(query: PreparedCloudArrivalQuery): boolean {
  const state = query.state;
  const projects = [...state.projects, ...state.completions.map(fact => fact.project)];
  const projectIds = new Set<string>();
  const cityIds = new Set<string>();
  const activeSites = new Set<string>();
  const activeNames = new Set<string>();
  for (const project of projects) {
    const target = project.target;
    if (projectIds.has(target.projectId) || cityIds.has(target.settlementId)
      || project.startedYear > query.observedYear
      || !project.requiredComponentIds.every(id => query.requiredComponentIds.includes(id))) return false;
    projectIds.add(target.projectId); cityIds.add(target.settlementId);
  }
  for (const project of state.projects) {
    const key = normalizeSettlementName(project.target.name).toLocaleLowerCase();
    if (activeSites.has(project.target.siteId) || activeNames.has(key)) return false;
    activeSites.add(project.target.siteId); activeNames.add(key);
  }
  const deliveries = new Map<string, PreparedCloudComponentArrival>();
  const components = new Map<string, PreparedCloudComponentArrival>();
  for (const arrival of [...state.arrivals, query.arrival]) {
    const project = projects.find(item => item.target.projectId === arrival.projectId);
    if (!project || !project.requiredComponentIds.includes(arrival.componentId)
      || arrival.launchedYear < project.startedYear || arrival.arrivalYear > query.observedYear) return false;
    const oldDelivery = deliveries.get(arrival.deliveryId);
    const key = JSON.stringify([arrival.projectId, arrival.componentId]);
    const oldComponent = components.get(key);
    if (oldDelivery && !hasSameCloudComponentFact(oldDelivery, arrival)
      || oldComponent && !hasSameCloudComponentFact(oldComponent, arrival)) return false;
    deliveries.set(arrival.deliveryId, arrival); components.set(key, arrival);
  }
  // Stored delivery IDs must be unique; only the incoming exact replay may repeat an ID.
  if (new Set(state.arrivals.map(arrival => arrival.deliveryId)).size !== state.arrivals.length) return false;
  for (const fact of state.completions) {
    const canonical = getCloudRequiredArrivalYear(fact.project, state.arrivals);
    if (canonical === null || fact.completedYear !== canonical || fact.completedYear > query.observedYear) return false;
  }
  return state.projects.every(project => getCloudRequiredArrivalYear(project, state.arrivals) === null);
}