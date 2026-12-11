import { hasContractKeys, isContractId, isContractObject, isPopulationCount } from './colonization-contract-validation';
import { isColonyPopulationTuning } from './colonization-economy.validation';
import type { OrdinaryPopulationCapacityQuery } from './colonization-population-capacity.model';
import { isPreparedRegionSizeRead } from './colonization-region-size-read.validation';

/** Call only after the owning query checks its own enumerable data descriptors. */
export function hasValidOrdinarySizeFacts(value: Record<string, unknown>): boolean {
  return (value['planetId'] === 'mars' || value['planetId'] === 'venus')
    && isContractId(value['regionId']) && isPreparedRegionSizeRead(value['regionSize'])
    && value['regionSize'].read.planetId === value['planetId']
    && value['regionSize'].read.regionId === value['regionId'];
}

export function isOrdinaryPopulationCapacityQuery(value: unknown): value is OrdinaryPopulationCapacityQuery {
  return isContractObject(value) && hasContractKeys(value,
    ['planetId', 'regionId', 'habitabilityStars', 'regionSize'], ['populationTuning'])
    && hasValidOrdinarySizeFacts(value)
    && isPopulationCount(value['habitabilityStars']) && value['habitabilityStars'] <= 5
    && (!Object.hasOwn(value, 'populationTuning') || value['populationTuning'] === null
      || isColonyPopulationTuning(value['populationTuning']));
}