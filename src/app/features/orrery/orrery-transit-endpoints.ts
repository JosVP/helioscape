import { ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR } from '@app/core/systems/orrery-shipment-scheduling.config';
import * as THREE from 'three';
import { PLANET_ORBITS } from './orrery-scene.config';
import type { OrreryMoonObject } from './orrery-scene.types';

/** Predicts a planet's render position after a game-year transfer duration. */
export function predictTransitDestination(
  planetId: string,
  currentPosition: THREE.Vector3,
  remainingGameYears: number,
): THREE.Vector3 {
  const orbit = PLANET_ORBITS[planetId];
  if (!orbit) return currentPosition.clone();
  const radius = Math.hypot(currentPosition.x, currentPosition.z);
  const currentAngle = Math.atan2(currentPosition.z, currentPosition.x);
  const angularDistance = ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR /
    orbit.orbitalPeriod * remainingGameYears;
  const arrivalAngle = currentAngle - angularDistance;
  return new THREE.Vector3(
    Math.cos(arrivalAngle) * radius,
    currentPosition.y,
    Math.sin(arrivalAngle) * radius,
  );
}

export function resolveTransitArrivalPosition(
  endpointId: string,
  currentPosition: THREE.Vector3,
  remainingGameYears: number,
  planetMeshes: ReadonlyMap<string, THREE.Mesh>,
  moons: ReadonlyMap<string, OrreryMoonObject>,
): THREE.Vector3 {
  const moon = moons.get(endpointId);
  if (!moon) return predictTransitDestination(endpointId, currentPosition, remainingGameYears);
  const parent = planetMeshes.get(moon.parentId);
  if (!parent) return currentPosition.clone();
  const parentArrival = predictTransitDestination(moon.parentId, parent.position, remainingGameYears);
  return parentArrival.add(currentPosition.clone().sub(parent.position));
}