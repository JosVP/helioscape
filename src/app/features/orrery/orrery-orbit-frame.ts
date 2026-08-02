import * as THREE from 'three';
import { ORBIT_SPEED_FACTOR } from './orrery-scene.config';
import type { PlanetOrreryConfig } from './orrery-scene.types';

export interface OrreryOrbitFrameParams {
  readonly isPaused: boolean;
  readonly frameMultiplier: number;
  readonly planetOrbitEntries: readonly [string, PlanetOrreryConfig][];
  readonly planetAngles: Map<string, number>;
  readonly planetMeshes: ReadonlyMap<string, THREE.Mesh>;
  readonly hitAreaMeshes: ReadonlyMap<string, THREE.Mesh>;
}

export function updateOrreryPlanetOrbits(params: OrreryOrbitFrameParams): void {
  for (const [id, config] of params.planetOrbitEntries) {
    const previousAngle = params.planetAngles.get(id) ?? config.initialAngle;
    const angleDelta = params.isPaused
      ? 0
      : (ORBIT_SPEED_FACTOR * params.frameMultiplier) / config.orbitalPeriod;
    const angle = previousAngle - angleDelta;
    const x = Math.cos(angle) * config.orreryRadius;
    const z = Math.sin(angle) * config.orreryRadius;
    params.planetAngles.set(id, angle);
    params.planetMeshes.get(id)?.position.set(x, 0, z);
    params.hitAreaMeshes.get(id)?.position.set(x, 0, z);
  }
}
