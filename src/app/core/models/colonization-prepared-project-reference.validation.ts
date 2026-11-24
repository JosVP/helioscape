import type { PreparedProjectLookupQuery, PreparedProjectReference } from './colonization-prepared-project-reference.model';
import { hasContractKeys, isContractArray, isContractId, isContractObject } from './colonization-contract-validation';
import { isPreparedSettlerTarget } from './colonization-settler.validation';
import { isPreparedTerminatorCommissionClaim, isPreparedTerminatorExpansionClaim } from './colonization-prepared-terminator-claim.validation';

export function isPreparedProjectReference(value: unknown): value is PreparedProjectReference {
  if (!isContractObject(value) || !hasContractKeys(value, ['kind', 'phase'], ['target', 'claim'])
    || (value['phase'] !== 'pending' && value['phase'] !== 'retired')) return false;
  if (value['kind'] === 'cloud_construction') return hasContractKeys(value, ['kind', 'phase', 'target'])
    && isPreparedSettlerTarget(value['target']) && value['target'].kind === 'cloud_project';
  return hasContractKeys(value, ['kind', 'phase', 'claim'])
    && (value['kind'] === 'terminator_commission' ? isPreparedTerminatorCommissionClaim(value['claim'])
      : value['kind'] === 'terminator_expansion' && isPreparedTerminatorExpansionClaim(value['claim']));
}

export function getPreparedProjectReferenceId(reference: PreparedProjectReference): string {
  return reference.kind === 'cloud_construction' ? reference.target.projectId : reference.claim.projectId;
}

export function isPreparedProjectReferenceRoster(value: unknown): value is readonly PreparedProjectReference[] {
  return isContractArray(value) && value.every(isPreparedProjectReference)
    && new Set(value.map(getPreparedProjectReferenceId)).size === value.length;
}

export function isPreparedProjectLookupQuery(value: unknown): value is PreparedProjectLookupQuery {
  return isContractObject(value) && hasContractKeys(value, ['projectId', 'references'])
    && isContractId(value['projectId']) && isPreparedProjectReferenceRoster(value['references']);
}