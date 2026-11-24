import type { PreparedCloudSiteQuery } from './colonization-prepared-cloud-claim.model';
import { hasContractKeys, isContractObject } from './colonization-contract-validation';
import { isSettlerTargetAvailabilityQuery } from './colonization-settler-target-query.validation';

export function isPreparedCloudSiteQuery(value: unknown): value is PreparedCloudSiteQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['target', 'settlements', 'pendingOrdinaryProjects', 'pendingCloudProjects',
    'cloudSites', 'focusDefinitions', 'investmentPresets', 'namePolicy'])) return false;
  // Reuse full target/record/catalog descriptor guards and whole-world identity coherence.
  const query = { ...value, ordinaryReach: null, ordinaryEnvironmentPermission: null };
  return isSettlerTargetAvailabilityQuery(query) && query.target.kind === 'cloud_project';
}