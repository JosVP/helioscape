import type { PreparedCloudArrivalQuery, PreparedCloudBuildProject,
  PreparedCloudComponentArrival, PreparedCloudCompletionBook } from './colonization-prepared-cloud-build.model';
import { hasContractKeys, isContractId, isContractObject, isFiniteQuantity,
  isPopulationCount } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isPreparedSettlerTarget } from './colonization-settler.validation';
import { isPreparedCloudSiteQuery } from './colonization-prepared-cloud-claim.validation';
import { hasCoherentCloudCompletionBook } from './colonization-prepared-cloud-build-facts';

export function isCloudRequiredComponentIds(value: unknown): value is readonly string[] {
  return isEconomyDataArray(value) && value.length === 3 && value.every(isContractId)
    && new Set(value).size === 3;
}

export function isPreparedCloudBuildProject(value: unknown): value is PreparedCloudBuildProject {
  return isContractObject(value) && hasContractKeys(value,
    ['target', 'startedYear', 'settlersCommitted', 'requiredComponentIds'])
    && isPreparedSettlerTarget(value['target']) && value['target'].kind === 'cloud_project'
    && isFiniteQuantity(value['startedYear']) && isPopulationCount(value['settlersCommitted'])
    && value['settlersCommitted'] > 0 && isCloudRequiredComponentIds(value['requiredComponentIds']);
}

export function isPreparedCloudComponentArrival(value: unknown): value is PreparedCloudComponentArrival {
  return isContractObject(value) && hasContractKeys(value,
    ['deliveryId', 'projectId', 'planetId', 'componentId', 'launchedYear', 'arrivalYear'])
    && isContractId(value['deliveryId']) && isContractId(value['projectId']) && value['planetId'] === 'venus'
    && isContractId(value['componentId']) && isFiniteQuantity(value['launchedYear'])
    && isFiniteQuantity(value['arrivalYear']) && value['arrivalYear'] >= value['launchedYear'];
}

export function isPreparedCloudCompletionBook(value: unknown): value is PreparedCloudCompletionBook {
  return isContractObject(value) && hasContractKeys(value, ['projects', 'arrivals', 'completions'])
    && isEconomyDataArray(value['projects']) && value['projects'].every(isPreparedCloudBuildProject)
    && isEconomyDataArray(value['arrivals']) && value['arrivals'].every(isPreparedCloudComponentArrival)
    && isEconomyDataArray(value['completions']) && value['completions'].every(fact =>
      isContractObject(fact) && hasContractKeys(fact, ['project', 'completedYear'])
      && isPreparedCloudBuildProject(fact['project']) && isFiniteQuantity(fact['completedYear']));
}

export function isPreparedCloudArrivalQuery(value: unknown): value is PreparedCloudArrivalQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['state', 'arrival', 'requiredComponentIds',
    'observedYear', 'cloudSites', 'focusDefinitions', 'investmentPresets', 'namePolicy'])
    || !isPreparedCloudCompletionBook(value['state']) || !isPreparedCloudComponentArrival(value['arrival'])
    || !isCloudRequiredComponentIds(value['requiredComponentIds']) || !isFiniteQuantity(value['observedYear'])) return false;
  const projects = [...value['state'].projects, ...value['state'].completions.map(fact => fact.project)];
  if (projects.length === 0 || !projects.every(project => isPreparedCloudSiteQuery({ target: project.target,
    settlements: [], pendingOrdinaryProjects: [], pendingCloudProjects: [{ target: project.target }], cloudSites: value['cloudSites'],
    focusDefinitions: value['focusDefinitions'], investmentPresets: value['investmentPresets'], namePolicy: value['namePolicy'] }))) {
    return false;
  }
  return hasCoherentCloudCompletionBook(value as unknown as PreparedCloudArrivalQuery);
}