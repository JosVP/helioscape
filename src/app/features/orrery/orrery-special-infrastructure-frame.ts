import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { updateVenusShadeInfrastructure } from './orrery-venus-shade-frame';

const DEGREES_TO_RADIANS = Math.PI / 180;
const MODEL_AXIS = new THREE.Vector3(0, 1, 0);
const ORBIT_PERIOD_YEARS = 18;
const SKYHOOK_SPINS_PER_ORBIT = 6;
const VENUS_TRIANGLE_SLOT_ANGLE = (Math.PI * 2) / 3;
const VENUS_RELAY_INCLINATION_DEGREES = 10;
const VENUS_RELAY_NIGHTSIDE_ANGLE_DEGREES = 32;

export function updateSpecialInfrastructure(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  visualGameYear: number
): void {
  const radius = getMeshRadius(anchor);
  object.scale.setScalar(radius * preset.scale);
  if (preset.visualModel === 'equatorial-ring') {
    object.position.copy(anchor.position);
    object.scale.setScalar(radius * preset.orbitRadiusFactor);
    object.quaternion.identity();
    return;
  }
  if (preset.visualModel === 'magnetic-umbrella') {
    placeMagneticUmbrella(object, preset, anchor, radius);
    return;
  }
  if (preset.visualModel === 'dyson-relay') {
    placeDysonRelay(object, preset, anchor, radius);
    return;
  }
  if (preset.visualModel === 'shade-array' || preset.visualModel === 'day-night-regulator') {
    updateVenusShadeInfrastructure(object, preset, anchor, radius, visualGameYear);
    return;
  }
  const localPosition = getOrbitPosition(preset, radius, visualGameYear);
  object.position.copy(anchor.position).add(localPosition);
  if (preset.visualModel === 'skyhook') {
    if (preset.anchorId === 'venus') {
      placeVenusTriangleSlot(object, preset, anchor, radius, VENUS_TRIANGLE_SLOT_ANGLE);
    }
    orientSpinningSkyhook(object, preset, visualGameYear);
    return;
  }
  if (preset.visualModel === 'volatile-depot') {
    placeVenusTriangleSlot(object, preset, anchor, radius, -VENUS_TRIANGLE_SLOT_ANGLE);
    orientVolatileDepot(object, anchor);
    updateVolatileDepotAxialSpin(object, preset, visualGameYear);
    return;
  }
  const toSun = object.position.clone().negate().normalize();
  const toPlanet = anchor.position.clone().sub(object.position).normalize();
  const mirrorNormal = toSun.add(toPlanet);
  if (mirrorNormal.lengthSq() < 0.01) mirrorNormal.copy(toPlanet);
  object.quaternion.setFromUnitVectors(MODEL_AXIS, mirrorNormal.normalize());
}

function orientVolatileDepot(object: THREE.Group, anchor: THREE.Mesh): void {
  const towardPlanet = anchor.position.clone().sub(object.position).normalize();
  const stableUp = MODEL_AXIS.clone().projectOnPlane(towardPlanet);
  if (stableUp.lengthSq() < 0.01) stableUp.set(0, 0, 1).projectOnPlane(towardPlanet);
  stableUp.normalize();
  const stableSide = towardPlanet.clone().cross(stableUp).normalize();
  object.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(towardPlanet, stableUp, stableSide)
  );
}

function updateVolatileDepotAxialSpin(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  visualGameYear: number
): void {
  const assembly = object.getObjectByName('volatile-depot-assembly');
  if (!assembly) return;
  const rotations = visualGameYear * (preset.axialSpinRotationsPerGameYear ?? 0);
  assembly.rotation.x = THREE.MathUtils.euclideanModulo(rotations, 1) * Math.PI * 2;
}

function placeVenusTriangleSlot(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number,
  phaseOffset: number
): void {
  const relayDirection = getRelayDirection(
    anchor,
    VENUS_RELAY_INCLINATION_DEGREES,
    VENUS_RELAY_NIGHTSIDE_ANGLE_DEGREES
  );
  const orbitTangent = MODEL_AXIS.clone().cross(relayDirection);
  if (orbitTangent.lengthSq() < 0.01) orbitTangent.set(1, 0, 0);
  orbitTangent.normalize();
  const direction = relayDirection
    .multiplyScalar(Math.cos(phaseOffset))
    .addScaledVector(orbitTangent, Math.sin(phaseOffset));
  object.position
    .copy(anchor.position)
    .addScaledVector(direction, radius * preset.orbitRadiusFactor);
}

function placeDysonRelay(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number
): void {
  const relayDirection = getRelayDirection(
    anchor,
    preset.inclinationDegrees,
    preset.relayNightsideAngleDegrees ?? 0
  );
  object.position
    .copy(anchor.position)
    .addScaledVector(relayDirection, radius * preset.orbitRadiusFactor);

  const receiverAxis = object.position.clone().negate().normalize();
  const emitterAxis = anchor.position
    .clone()
    .sub(object.position)
    .projectOnPlane(receiverAxis)
    .normalize();
  const thirdAxis = emitterAxis.clone().cross(receiverAxis).normalize();
  object.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(emitterAxis, receiverAxis, thirdAxis)
  );
  const emitterMount = object.getObjectByName('dyson-relay-emitter-mount');
  if (emitterMount) {
    const localTowardPlanet = anchor.position
      .clone()
      .sub(object.position)
      .normalize()
      .applyQuaternion(object.quaternion.clone().invert());
    emitterMount.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), localTowardPlanet);
  }
}

function getRelayDirection(
  anchor: THREE.Mesh,
  inclinationDegrees: number,
  nightsideAngleDegrees: number
): THREE.Vector3 {
  const towardSun = anchor.position.clone().negate();
  if (towardSun.lengthSq() < 0.01) towardSun.set(-1, 0, 0);
  towardSun.normalize();
  const terminator = new THREE.Vector3(0, 1, 0).cross(towardSun);
  if (terminator.lengthSq() < 0.01) terminator.set(1, 0, 0);
  terminator.normalize().applyAxisAngle(towardSun, inclinationDegrees * DEGREES_TO_RADIANS);
  const nightsideAngle = nightsideAngleDegrees * DEGREES_TO_RADIANS;
  return terminator
    .multiplyScalar(Math.cos(nightsideAngle))
    .addScaledVector(towardSun, -Math.sin(nightsideAngle))
    .normalize();
}

function placeMagneticUmbrella(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number
): void {
  const towardSun = anchor.position.clone().negate();
  if (towardSun.lengthSq() < 0.01) towardSun.set(-1, 0, 0);
  towardSun.normalize();
  object.position
    .copy(anchor.position)
    .addScaledVector(towardSun, radius * preset.orbitRadiusFactor);
  object.quaternion.setFromUnitVectors(MODEL_AXIS, towardSun);
}

function orientSpinningSkyhook(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  visualGameYear: number
): void {
  const inclination = preset.inclinationDegrees * DEGREES_TO_RADIANS;
  const spin =
    (preset.orbitAngleDegrees +
      (visualGameYear / ORBIT_PERIOD_YEARS) * 360 * SKYHOOK_SPINS_PER_ORBIT) *
    DEGREES_TO_RADIANS;
  const tetherDirection = new THREE.Vector3(
    Math.cos(spin),
    -Math.sin(spin) * Math.sin(inclination),
    Math.sin(spin) * Math.cos(inclination)
  ).normalize();
  object.quaternion.setFromUnitVectors(MODEL_AXIS, tetherDirection);
}

function getOrbitPosition(
  preset: OrreryInfrastructurePreset,
  radius: number,
  visualGameYear: number
): THREE.Vector3 {
  const phase =
    (preset.orbitAngleDegrees + (visualGameYear / ORBIT_PERIOD_YEARS) * 360) * DEGREES_TO_RADIANS;
  return new THREE.Vector3(Math.cos(phase), 0, Math.sin(phase))
    .multiplyScalar(radius * preset.orbitRadiusFactor)
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), preset.inclinationDegrees * DEGREES_TO_RADIANS);
}

function getMeshRadius(mesh: THREE.Mesh): number {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere?.radius ?? 1;
}
