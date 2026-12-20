import type { PreparedResearchOutpostCommissionClaim } from './colonization-prepared-outpost-claim.model';
import { hasContractKeys, isContractId, isContractObject } from './colonization-contract-validation';
import { isResearchOutpostPlanetId } from './colonization-outpost-world';

export function isPreparedResearchOutpostCommissionClaim(
  value: unknown,
): value is PreparedResearchOutpostCommissionClaim {
  return isContractObject(value) && hasContractKeys(value, ['kind', 'funding', 'projectId', 'outpostId',
    'planetId', 'siteId', 'claimedYear', 'name'])
    && value['kind'] === 'research_outpost_commission' && value['funding'] === 'unfunded'
    && isContractId(value['projectId']) && isContractId(value['outpostId'])
    && value['projectId'] !== value['outpostId']
    && typeof value['planetId'] === 'string' && isResearchOutpostPlanetId(value['planetId'])
    && isContractId(value['siteId']) && isSafeYear(value['claimedYear'])
    && typeof value['name'] === 'string' && value['name'].trim().length > 0;
}

function isSafeYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
