import type { OrreryInfrastructurePreset } from '@app/core/models';
import * as THREE from 'three';
import { PLANET_ORBITS } from './orrery-scene.config';
import {
  VENUS_SHADE_COOLING_SUPPORT_INWARD_OFFSET,
  VENUS_SHADE_COOLING_SUPPORT_ANGLE,
  VENUS_SHADE_DAY_NIGHT_SUPPORT_INWARD_OFFSET,
  VENUS_SHADE_DAY_NIGHT_SUPPORT_ANGLE,
} from './orrery-special-infrastructure-builder';

const WORLD_UP = new THREE.Vector3(0, 1, 0);
export const VENUS_SHADE_PRIMARY_ORBIT_RADIUS_SCALE = 0.78;
export const VENUS_SHADE_DAY_HOURS = 11;
export const VENUS_SHADE_NIGHT_HOURS = 9;
export const VENUS_SHADE_TRANSIT_HOURS = 2;
const HOURS_PER_CYCLE = VENUS_SHADE_DAY_HOURS + VENUS_SHADE_NIGHT_HOURS;
const DAY_HOLD_END = VENUS_SHADE_DAY_HOURS - VENUS_SHADE_TRANSIT_HOURS;
const DUSK_END = VENUS_SHADE_DAY_HOURS;
const NIGHT_HOLD_END = HOURS_PER_CYCLE - VENUS_SHADE_TRANSIT_HOURS;
const FORMATION_BASE_ORIENTATION = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), WORLD_UP)
);

export function updateVenusShadeInfrastructure(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number,
  visualGameYear: number
): void {
  if (preset.visualModel === 'day-night-regulator') {
    placeDayNightRegulator(object, preset, anchor, visualGameYear);
    return;
  }
  placeSunLineShade(object, preset, anchor, radius);
}

function placeDayNightRegulator(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  visualGameYear: number
): void {
  object.position.copy(anchor.position);
  object.quaternion.identity();

  const visualPeriodYears = preset.dayNightVisualPeriodYears ?? 20;
  const cycleProgress =
    THREE.MathUtils.euclideanModulo(visualGameYear, visualPeriodYears) / visualPeriodYears;
  const relativePhase = getVenusShadeRelativePhase(cycleProgress);
  const towardSun = anchor.position.clone().negate();
  towardSun.y = 0;
  if (towardSun.lengthSq() < 0.01) towardSun.set(-1, 0, 0);
  towardSun.normalize();
  const phase = Math.atan2(towardSun.z, towardSun.x) - relativePhase;
  const localOrbitRadius =
    (preset.orbitRadiusFactor / preset.scale) * VENUS_SHADE_PRIMARY_ORBIT_RADIUS_SCALE;
  const orbitDirection = new THREE.Vector3(Math.cos(phase), 0, Math.sin(phase));
  const formation = object.getObjectByName('venus-shade-orbital-formation');
  if (!formation) return;
  formation.position.copy(orbitDirection).multiplyScalar(localOrbitRadius);
  formation.quaternion.setFromAxisAngle(WORLD_UP, -phase).multiply(FORMATION_BASE_ORIENTATION);
  setSupportMirrorTransform(
    object,
    VENUS_SHADE_DAY_NIGHT_SUPPORT_ANGLE,
    VENUS_SHADE_DAY_NIGHT_SUPPORT_INWARD_OFFSET
  );
}

export function getVenusShadeRelativePhase(cycleProgress: number): number {
  const hour = THREE.MathUtils.euclideanModulo(cycleProgress, 1) * HOURS_PER_CYCLE;
  if (hour < DAY_HOLD_END) return Math.PI;
  if (hour < DUSK_END) {
    return Math.PI + Math.PI * smoothstep((hour - DAY_HOLD_END) / VENUS_SHADE_TRANSIT_HOURS);
  }
  if (hour < NIGHT_HOLD_END) return Math.PI * 2;
  return Math.PI * 2 + Math.PI * smoothstep((hour - NIGHT_HOLD_END) / VENUS_SHADE_TRANSIT_HOURS);
}

function smoothstep(value: number): number {
  return value * value * (3 - 2 * value);
}

function placeSunLineShade(
  object: THREE.Group,
  preset: OrreryInfrastructurePreset,
  anchor: THREE.Mesh,
  radius: number
): void {
  const towardSun = anchor.position.clone().negate();
  if (towardSun.lengthSq() < 0.01) towardSun.set(-1, 0, 0);
  towardSun.y = 0;
  towardSun.normalize();
  const sunwardFraction = preset.shadeSunwardOrbitFraction;
  if (sunwardFraction === undefined) {
    object.position
      .copy(anchor.position)
      .addScaledVector(towardSun, radius * preset.orbitRadiusFactor);
  } else {
    const innerOrbitRadius = PLANET_ORBITS['mercury']?.orreryRadius ?? 5;
    const targetRadius = THREE.MathUtils.lerp(
      anchor.position.length(),
      innerOrbitRadius,
      sunwardFraction
    );
    object.position.copy(anchor.position).setLength(targetRadius);
  }
  const localXAxis = towardSun.clone().cross(WORLD_UP).normalize();
  object.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(localXAxis, towardSun, WORLD_UP)
  );
  const formation = object.getObjectByName('venus-shade-orbital-formation');
  if (!formation) return;
  formation.position.set(0, 0, 0);
  formation.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
  setSupportMirrorTransform(
    object,
    VENUS_SHADE_COOLING_SUPPORT_ANGLE,
    VENUS_SHADE_COOLING_SUPPORT_INWARD_OFFSET
  );
}

function setSupportMirrorTransform(object: THREE.Group, angle: number, inwardOffset: number): void {
  for (const [name, side] of [
    ['shade-support-reflector-left', -1],
    ['shade-support-reflector-right', 1],
  ] as const) {
    const support = object.getObjectByName(name);
    support?.position.setY(inwardOffset);
    support?.rotation.set(0, 0, side * angle);
  }
}
