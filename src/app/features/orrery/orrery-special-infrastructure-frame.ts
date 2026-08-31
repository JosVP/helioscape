import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { updateVenusShadeInfrastructure } from './orrery-venus-shade-frame';

const DEGREES_TO_RADIANS = Math.PI / 180;
const MODEL_AXIS = new THREE.Vector3(0, 1, 0);
const ORBIT_PERIOD_YEARS = 18;
const SKYHOOK_SPINS_PER_ORBIT = 6;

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
    orientSpinningSkyhook(object, preset, visualGameYear);
    return;
  }
  const toSun = object.position.clone().negate().normalize();
  const toPlanet = anchor.position.clone().sub(object.position).normalize();
  const mirrorNormal = toSun.add(toPlanet);
  if (mirrorNormal.lengthSq() < 0.01) mirrorNormal.copy(toPlanet);
  object.quaternion.setFromUnitVectors(MODEL_AXIS, mirrorNormal.normalize());
}

function placeDysonRelay(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number
): void {
  const towardSun = anchor.position.clone().negate();
  if (towardSun.lengthSq() < 0.01) towardSun.set(-1, 0, 0);
  towardSun.normalize();
  const terminator = new THREE.Vector3(0, 1, 0).cross(towardSun);
  if (terminator.lengthSq() < 0.01) terminator.set(1, 0, 0);
  terminator.normalize().applyAxisAngle(towardSun, preset.inclinationDegrees * DEGREES_TO_RADIANS);
  const nightsideAngle = (preset.relayNightsideAngleDegrees ?? 0) * DEGREES_TO_RADIANS;
  const relayDirection = terminator
    .multiplyScalar(Math.cos(nightsideAngle))
    .addScaledVector(towardSun, -Math.sin(nightsideAngle));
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
