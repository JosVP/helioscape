import { hasContractKeys, isContractObject } from './colonization-contract-validation';
import type { PreparedRegionSizeRead } from './colonization-region-size-catalog.model';
import { isRegionSizeRead } from './colonization-region-size.validation';

/** Descriptive preparation only; a ready sample never supplies real-map authority. */
export function isPreparedRegionSizeRead(value: unknown): value is PreparedRegionSizeRead {
  return isContractObject(value) && hasContractKeys(value, ['purpose', 'read'])
    && (value['purpose'] === 'sample' || value['purpose'] === 'mock'
      || value['purpose'] === 'real-map-unavailable')
    && isRegionSizeRead(value['read'])
    && (value['purpose'] !== 'real-map-unavailable' || value['read'].status === 'unavailable');
}