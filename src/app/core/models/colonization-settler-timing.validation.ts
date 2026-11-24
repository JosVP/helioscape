import { hasContractKeys, isContractId, isContractObject, isPositiveQuantity }
  from './colonization-contract-validation';
import type { SettlerLaunchDefinition } from './colonization-settler-timing.model';
import type { VisualOrbitDefinitions } from '../systems/orrery-shipment-scheduling.config';

export function isSettlerTimingYear(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
    && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
}

export function isSettlerOrbitDefinitions(value: unknown): value is VisualOrbitDefinitions {
  return isContractObject(value) && hasContractKeys(value, ['mercury', 'venus', 'earth', 'mars'])
    && ['mercury', 'venus', 'earth', 'mars'].every(key => {
      const orbit = value[key];
      return isContractObject(orbit) && hasContractKeys(orbit,
        ['orbitalPeriodYears', 'orbitalRadiusAu', 'initialAngleRadians'])
        && isPositiveQuantity(orbit['orbitalPeriodYears']) && isPositiveQuantity(orbit['orbitalRadiusAu'])
        && typeof orbit['initialAngleRadians'] === 'number' && Number.isFinite(orbit['initialAngleRadians']);
    });
}

export function isSettlerLaunchDefinition(value: unknown): value is SettlerLaunchDefinition {
  if (!isContractObject(value) || !hasContractKeys(value,
    ['kind', 'routeId', 'destinationPlanetId'], ['intervalYears', 'offsetYear', 'orbits', 'eventDefinition'])
    || !isContractId(value['routeId'])
    || (value['destinationPlanetId'] !== 'mars' && value['destinationPlanetId'] !== 'venus')) return false;
  if (value['kind'] === 'periodic') return hasContractKeys(value,
    ['kind', 'routeId', 'destinationPlanetId', 'intervalYears', 'offsetYear'])
    && isPositiveQuantity(value['intervalYears']) && typeof value['offsetYear'] === 'number'
    && Number.isFinite(value['offsetYear']);
  return value['kind'] === 'analytical' && hasContractKeys(value,
    ['kind', 'routeId', 'destinationPlanetId', 'orbits', 'eventDefinition'])
    && isSettlerOrbitDefinitions(value['orbits'])
    && (value['eventDefinition'] === 'alignment' || value['eventDefinition'] === 'window_close');
}