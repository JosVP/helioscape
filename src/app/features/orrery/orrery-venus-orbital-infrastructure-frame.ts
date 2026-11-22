import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';

const DEGREES_TO_RADIANS = Math.PI / 180;
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const VENUS_RELAY_INCLINATION_DEGREES = 10;
const VENUS_RELAY_NIGHTSIDE_ANGLE_DEGREES = 32;

export function updateVolatileDepot(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number,
  visualGameYear: number,
  phaseOffset: number
): void {
  placeVenusTriangleSlot(object, preset, anchor, radius, phaseOffset);
  orientTowardPlanet(object, anchor);
  const assembly = object.getObjectByName('volatile-depot-assembly');
  if (!assembly) return;
  const rotations = visualGameYear * (preset.axialSpinRotationsPerGameYear ?? 0);
  assembly.rotation.x = THREE.MathUtils.euclideanModulo(rotations, 1) * Math.PI * 2;
}

export function placeVenusTriangleSlot(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number,
  phaseOffset: number
): void {
  const relayDirection = getRelayDirection(
    anchor, VENUS_RELAY_INCLINATION_DEGREES, VENUS_RELAY_NIGHTSIDE_ANGLE_DEGREES
  );
  const orbitTangent = WORLD_UP.clone().cross(relayDirection);
  if (orbitTangent.lengthSq() < 0.01) orbitTangent.set(1, 0, 0);
  orbitTangent.normalize();
  const direction = relayDirection
    .multiplyScalar(Math.cos(phaseOffset))
    .addScaledVector(orbitTangent, Math.sin(phaseOffset));
  object.position
    .copy(anchor.position)
    .addScaledVector(direction, radius * preset.orbitRadiusFactor);
}

export function placeDysonRelay(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number
): void {
  const relayDirection = getRelayDirection(
    anchor, preset.inclinationDegrees, preset.relayNightsideAngleDegrees ?? 0
  );
  object.position.copy(anchor.position).addScaledVector(
    relayDirection, radius * preset.orbitRadiusFactor
  );
  const receiverAxis = object.position.clone().negate().normalize();
  const emitterAxis = anchor.position.clone().sub(object.position)
    .projectOnPlane(receiverAxis).normalize();
  const thirdAxis = emitterAxis.clone().cross(receiverAxis).normalize();
  object.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(emitterAxis, receiverAxis, thirdAxis)
  );
  const emitterMount = object.getObjectByName('dyson-relay-emitter-mount');
  if (!emitterMount) return;
  const localTowardPlanet = anchor.position.clone().sub(object.position).normalize()
    .applyQuaternion(object.quaternion.clone().invert());
  emitterMount.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), localTowardPlanet);
}

function orientTowardPlanet(object: THREE.Group, anchor: THREE.Mesh): void {
  const towardPlanet = anchor.position.clone().sub(object.position).normalize();
  const stableUp = WORLD_UP.clone().projectOnPlane(towardPlanet);
  if (stableUp.lengthSq() < 0.01) stableUp.set(0, 0, 1).projectOnPlane(towardPlanet);
  stableUp.normalize();
  const stableSide = towardPlanet.clone().cross(stableUp).normalize();
  object.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(towardPlanet, stableUp, stableSide)
  );
}

function getRelayDirection(
  anchor: THREE.Mesh,
  inclinationDegrees: number,
  nightsideAngleDegrees: number
): THREE.Vector3 {
  const towardSun = anchor.position.clone().negate();
  if (towardSun.lengthSq() < 0.01) towardSun.set(-1, 0, 0);
  towardSun.normalize();
  const terminator = WORLD_UP.clone().cross(towardSun);
  if (terminator.lengthSq() < 0.01) terminator.set(1, 0, 0);
  terminator.normalize().applyAxisAngle(towardSun, inclinationDegrees * DEGREES_TO_RADIANS);
  const nightsideAngle = nightsideAngleDegrees * DEGREES_TO_RADIANS;
  return terminator.multiplyScalar(Math.cos(nightsideAngle))
    .addScaledVector(towardSun, -Math.sin(nightsideAngle)).normalize();
}
