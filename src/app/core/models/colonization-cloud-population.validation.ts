import type { CloudSettlementPopulationConfig } from './colonization-cloud-settlement.model';
import { hasContractKeys, isContractObject, isPopulationCount } from './colonization-contract-validation';

export function isCloudSettlementPopulationConfig(value: unknown): value is CloudSettlementPopulationConfig {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'establishedThreshold', 'developedThreshold', 'highlyDevelopedThreshold', 'hardCapacity',
  ])) return false;
  const established = value['establishedThreshold'];
  const developed = value['developedThreshold'];
  const highlyDeveloped = value['highlyDevelopedThreshold'];
  const capacity = value['hardCapacity'];
  return isPopulationCount(established) && established > 0
    && isPopulationCount(developed) && developed > established
    && isPopulationCount(highlyDeveloped) && highlyDeveloped > developed
    && isPopulationCount(capacity) && capacity > highlyDeveloped;
}
