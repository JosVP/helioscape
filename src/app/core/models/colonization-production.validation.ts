import type { RegionCharacteristicSnapshot } from './colonization-characteristics.model';
import { hasContractKeys, isContractObject, isFiniteQuantity, isPopulationCount } from './colonization-contract-validation';
import { isColonyEconomyTuning, isColonyPopulationTuning } from './colonization-economy.validation';
import type { RoleProductionQuery, SecondaryPotentialCapQuery, SecondaryRegionalPotential,
  SecondaryRoleProductionQuery, SettlementProductionQuery } from './colonization-production.model';
import { isRegionalOrCloudSettlementRecord, isSettlementFocus } from './colonization-settlement.validation';
import { isHabitabilityStarCount } from './colonization-tier.validation';
import { isPreparedRegionSizeRead } from './colonization-region-size-read.validation';

/** Missing/null dependencies gate; a supplied undefined or malformed dependency rejects. */
function optionalDependency(value: Record<string, unknown>, key: string,
  guard: (input: unknown) => boolean): boolean {
  return !Object.hasOwn(value, key) || value[key] === null || guard(value[key]);
}

export function isSecondaryRegionalPotential(value: unknown): value is SecondaryRegionalPotential {
  return isContractObject(value) && hasContractKeys(value, ['focus', 'fullRoleProductionPerYear'])
    && isSettlementFocus(value['focus']) && isFiniteQuantity(value['fullRoleProductionPerYear']);
}

export function isRegionCharacteristicSnapshot(value: unknown): value is RegionCharacteristicSnapshot {
  if (!isContractObject(value) || !hasContractKeys(value, ['fertilityStars', 'habitabilityStars',
    'authoredMineralsStars', 'effectiveMineralsStars', 'mineralReason', 'miningForbidden'])
    || !['fertilityStars', 'habitabilityStars', 'authoredMineralsStars', 'effectiveMineralsStars']
      .every(key => isHabitabilityStarCount(value[key]))) return false;
  switch (value['mineralReason']) {
    case 'authored': return value['effectiveMineralsStars'] === value['authoredMineralsStars']
      && value['miningForbidden'] === false;
    case 'underwater': return value['effectiveMineralsStars'] === 0 && value['miningForbidden'] === true;
    case 'engineered_cloud_site': return value['fertilityStars'] === 3 && value['habitabilityStars'] === 3
      && value['authoredMineralsStars'] === 0 && value['effectiveMineralsStars'] === 0
      && value['miningForbidden'] === true;
    default: return false;
  }
}

const roleKeys = ['assignedPopulation', 'focus', 'matchingStars'];
const roleDependencies = ['outputModifier', 'economyTuning'];

function validRole(value: Record<string, unknown>): boolean {
  return isPopulationCount(value['assignedPopulation']) && isSettlementFocus(value['focus'])
    && isHabitabilityStarCount(value['matchingStars'])
    && optionalDependency(value, 'outputModifier', isFiniteQuantity)
    && optionalDependency(value, 'economyTuning', isColonyEconomyTuning);
}

export function isRoleProductionQuery(value: unknown): value is RoleProductionQuery {
  return isContractObject(value) && hasContractKeys(value, roleKeys, roleDependencies) && validRole(value);
}

export function isSecondaryRoleProductionQuery(value: unknown): value is SecondaryRoleProductionQuery {
  if (!isContractObject(value) || !hasContractKeys(value, roleKeys, [...roleDependencies, 'secondaryRegionalPotential'])
    || !validRole(value) || !optionalDependency(value, 'secondaryRegionalPotential', isSecondaryRegionalPotential)) return false;
  const potential = value['secondaryRegionalPotential'];
  return potential == null || (isSecondaryRegionalPotential(potential) && potential.focus === value['focus']);
}

export function isSecondaryPotentialCapQuery(value: unknown): value is SecondaryPotentialCapQuery {
  return isContractObject(value) && hasContractKeys(value, ['rawAssignedRoleOutput', 'fullRegionalPotential'])
    && isFiniteQuantity(value['rawAssignedRoleOutput']) && isFiniteQuantity(value['fullRegionalPotential']);
}

export function isSettlementProductionQuery(value: unknown): value is SettlementProductionQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['settlement', 'characteristics', 'regionSize'],
    ['economyTuning', 'populationTuning'])
    || !isRegionalOrCloudSettlementRecord(value['settlement'])
    || !isRegionCharacteristicSnapshot(value['characteristics'])
    || !isPreparedRegionSizeRead(value['regionSize'])
    || !optionalDependency(value, 'economyTuning', isColonyEconomyTuning)
    || !optionalDependency(value, 'populationTuning', isColonyPopulationTuning)) return false;
  const settlement = value['settlement'];
  const characteristics = value['characteristics'];
  const expectedReason = settlement.kind === 'cloud' ? 'engineered_cloud_site'
    : settlement.environment === 'underwater' ? 'underwater' : 'authored';
  if (characteristics.mineralReason !== expectedReason) return false;
  if (settlement.kind === 'ordinary' && settlement.environment === 'underwater'
    && settlement.secondaryFocus !== null) return false;
  return value['regionSize'].read.planetId === settlement.planetId
    && (settlement.kind === 'cloud' || value['regionSize'].read.regionId === settlement.regionId);
}