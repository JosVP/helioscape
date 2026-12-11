import { hasContractKeys, isContractId, isContractObject } from './colonization-contract-validation';
import { isColonyPopulationTuning } from './colonization-economy.validation';
import type { PreparedRegionScaleFacts } from './colonization-region-scale.model';
import { isPreparedRegionSizeRead } from './colonization-region-size-read.validation';

/** All fields are required own enumerable data; no absent-tuning or size defaults. */
export function isPreparedRegionScaleFacts(value: unknown): value is PreparedRegionScaleFacts {
  try {
    return isContractObject(value) && hasContractKeys(value, ['mapId', 'regionSize', 'populationTuning'])
      && isContractId(value['mapId']) && isPreparedRegionSizeRead(value['regionSize'])
      && value['mapId'] === value['regionSize'].read.mapId
      && (value['populationTuning'] === null || isColonyPopulationTuning(value['populationTuning']));
  } catch {
    // Unknown inputs can include revoked proxies or throwing reflection traps.
    return false;
  }
}