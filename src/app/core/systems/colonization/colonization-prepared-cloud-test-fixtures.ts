import sitesJson from '../../../../../public/data/ai/colonization/cloud-sites.json';
import venusJson from '../../../../../public/data/colonization/venus.json';
import type { PreparedCloudSiteQuery } from '../../models/colonization-prepared-cloud-claim.model';
import type { PreparedCloudArrivalQuery, PreparedCloudBuildProject,
  PreparedCloudComponentArrival, PreparedCloudCompletionBook } from '../../models/colonization-prepared-cloud-build.model';
import { isPreparedAtmosphericSiteDefinitions } from '../../models/colonization-prepared-atmospheric-site.validation';
import { cloudSettlerQuery } from './colonization-settler-test-fixtures';

export function preparedCloudSiteQuery(): PreparedCloudSiteQuery {
  const base = cloudSettlerQuery();
  const sites: unknown = structuredClone(sitesJson);
  if (!isPreparedAtmosphericSiteDefinitions(sites)) throw new Error('Invalid provisional fixture');
  return { target: { ...base.target, kind: 'cloud_project', planetId: 'venus', projectId: 'cloud-project-1',
    settlementId: 'cloud-settlement-1', name: 'Cloud Horizon', siteId: sites[0].definition.id,
    primaryFocus: 'city', investmentPresetId: 'standard' }, settlements: [], pendingOrdinaryProjects: [],
  pendingCloudProjects: [], cloudSites: sites.map(site => site.definition), focusDefinitions: base.focusDefinitions,
  investmentPresets: base.investmentPresets, namePolicy: base.namePolicy };
}

export function preparedCloudProject(): PreparedCloudBuildProject {
  return { target: preparedCloudSiteQuery().target, startedYear: 2100, settlersCommitted: 17,
    requiredComponentIds: [...venusJson.cloudSettlements.componentIds] };
}

export function preparedCloudArrival(index = 0): PreparedCloudComponentArrival {
  const componentId = venusJson.cloudSettlements.componentIds[index];
  if (!componentId) throw new Error('Missing authored component');
  return { deliveryId: `delivery-${index}`, projectId: 'cloud-project-1', planetId: 'venus',
    componentId, launchedYear: 2101 + index, arrivalYear: 2105 + index };
}

export function preparedCloudArrivalQuery(state?: PreparedCloudCompletionBook,
  arrival = preparedCloudArrival()): PreparedCloudArrivalQuery {
  const base = preparedCloudSiteQuery();
  return { state: state ?? { projects: [preparedCloudProject()], arrivals: [], completions: [] }, arrival,
    observedYear: 2200, requiredComponentIds: [...venusJson.cloudSettlements.componentIds], cloudSites: base.cloudSites,
    focusDefinitions: base.focusDefinitions, investmentPresets: base.investmentPresets, namePolicy: base.namePolicy };
}