import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';

const DEGREES_TO_RADIANS = Math.PI / 180;
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const LINK_CURVE_POINT_COUNT = 17;

export function updateOrbitalDeploymentNetwork(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number,
  visualGameYear: number
): void {
  const config = preset.orbitalDeploymentNetwork;
  if (!config) return;
  object.position.copy(anchor.position);
  object.quaternion.identity();
  object.scale.setScalar(radius * preset.scale);
  const hubPhase = (visualGameYear / config.hubOrbitPeriodYears) * Math.PI * 2;
  const satellitePhase = (visualGameYear / config.satelliteOrbitPeriodYears) * Math.PI * 2;
  const hub = object.getObjectByName('odn-command-hub');
  if (!hub) return;
  hub.position.copy(sampleOrbit(
    config.hubOrbitRadiusFactor / preset.scale,
    hubPhase + config.hubPhaseDegrees * DEGREES_TO_RADIANS,
    config.hubPlaneInclinationDegrees,
    config.hubPlaneLongitudeDegrees
  ));
  orientTowardOrigin(hub);
  config.satellitePlaneInclinationsDegrees.forEach((inclination, index) => {
    const satellite = object.getObjectByName(`odn-dispenser-satellite-${index}`);
    const link = object.getObjectByName(`odn-network-link-${index}`);
    if (!satellite || !(link instanceof THREE.Line)) return;
    const orbitRadiusFactor =
      config.satelliteOrbitRadiusFactor + config.satelliteOrbitRadiusStepFactor * index;
    satellite.position.copy(sampleOrbit(
      orbitRadiusFactor / preset.scale,
      satellitePhase + (config.satellitePhaseDegrees[index] ?? 0) * DEGREES_TO_RADIANS,
      inclination,
      config.satellitePlaneLongitudeDegrees[index] ?? 0
    ));
    orientTowardOrigin(satellite);
    updateLink(link, hub.position, satellite.position);
  });
}

function sampleOrbit(
  radius: number,
  phase: number,
  inclinationDegrees: number,
  longitudeDegrees: number
): THREE.Vector3 {
  return new THREE.Vector3(Math.cos(phase) * radius, 0, Math.sin(phase) * radius)
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), inclinationDegrees * DEGREES_TO_RADIANS)
    .applyAxisAngle(WORLD_UP, longitudeDegrees * DEGREES_TO_RADIANS);
}

function orientTowardOrigin(object: THREE.Object3D): void {
  const inward = object.position.clone().negate().normalize();
  const stableUp = WORLD_UP.clone().projectOnPlane(inward);
  if (stableUp.lengthSq() < 0.01) stableUp.set(0, 0, 1).projectOnPlane(inward);
  stableUp.normalize();
  const side = inward.clone().cross(stableUp).normalize();
  object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(inward, stableUp, side));
}

function updateLink(link: THREE.Line, start: THREE.Vector3, end: THREE.Vector3): void {
  const positions = link.geometry.getAttribute('position');
  const midpointDirection = start.clone().normalize().add(end.clone().normalize());
  if (midpointDirection.lengthSq() < 0.01) midpointDirection.copy(start).cross(WORLD_UP);
  if (midpointDirection.lengthSq() < 0.01) midpointDirection.set(0, 0, 1);
  const control = midpointDirection
    .normalize()
    .multiplyScalar(Math.max(start.length(), end.length()) * 1.08);
  for (let index = 0; index < LINK_CURVE_POINT_COUNT; index += 1) {
    const progress = index / (LINK_CURVE_POINT_COUNT - 1);
    const inverse = 1 - progress;
    const point = start.clone().multiplyScalar(inverse * inverse)
      .addScaledVector(control, 2 * inverse * progress)
      .addScaledVector(end, progress * progress);
    positions.setXYZ(index, point.x, point.y, point.z);
  }
  positions.needsUpdate = true;
  link.geometry.computeBoundingSphere();
  link.computeLineDistances();
}
