import type { PreparedAtmosphericSiteDefinition } from './colonization-prepared-atmospheric-site.model';
import { hasContractKeys, isContractId, isContractObject } from './colonization-contract-validation';
import { isEconomyDataArray } from './colonization-economy-query-helpers';
import { isCloudSiteDefinition } from './colonization-site.validation';

function isCoordinate(value: unknown, maximum: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= maximum;
}

export function isPreparedAtmosphericSiteDefinition(value: unknown): value is PreparedAtmosphericSiteDefinition {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['definition', 'displayName', 'position', 'description', 'authoringStatus'])
    || !isContractObject(value['definition']) || !hasContractKeys(value['definition'],
      ['kind', 'id', 'planetId', 'characteristics', 'allowedFocuses'])
    || !isEconomyDataArray(value['definition']['allowedFocuses'])
    || !isCloudSiteDefinition(value['definition']) || !isContractId(value['displayName'])
    || !isContractId(value['description']) || value['authoringStatus'] !== 'placeholder') return false;
  const position = value['position'];
  return isContractObject(position) && hasContractKeys(position, ['latitudeDegrees', 'longitudeDegrees'])
    && isCoordinate(position['latitudeDegrees'], 90) && isCoordinate(position['longitudeDegrees'], 180);
}

export function isPreparedAtmosphericSiteDefinitions(value: unknown): value is readonly PreparedAtmosphericSiteDefinition[] {
  return isEconomyDataArray(value) && value.length > 0 && value.every(isPreparedAtmosphericSiteDefinition)
    && new Set(value.map(site => site.definition.id)).size === value.length
    && new Set(value.map(site => site.displayName.trim().toLocaleLowerCase())).size === value.length
    && new Set(value.map(site => `${site.position.latitudeDegrees}/${site.position.longitudeDegrees}`)).size === value.length;
}