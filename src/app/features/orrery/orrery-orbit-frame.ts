import * as THREE from 'three';
import {
  ORRERY_ORBIT_EPOCH_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR,
} from '@app/core/systems/orrery-shipment-scheduling.config';
import type { PlanetOrreryConfig } from './orrery-scene.types';

export interface OrreryOrbitFrameParams {
  readonly visualGameYear: number;
  readonly planetOrbitEntries: readonly [string, PlanetOrreryConfig][];
  readonly planetAngles: Map<string, number>;
  readonly planetMeshes: ReadonlyMap<string, THREE.Mesh>;
  readonly hitAreaMeshes: ReadonlyMap<string, THREE.Mesh>;
}

export function updateOrreryPlanetOrbits(params: OrreryOrbitFrameParams): void {
  const elapsedGameYears = params.visualGameYear - ORRERY_ORBIT_EPOCH_GAME_YEAR;
  for (const [id, config] of params.planetOrbitEntries) {
    const angle = config.initialAngle -
      elapsedGameYears * ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR / config.orbitalPeriod;
    const x = Math.cos(angle) * config.orreryRadius;
    const z = Math.sin(angle) * config.orreryRadius;
    params.planetAngles.set(id, angle);
    params.planetMeshes.get(id)?.position.set(x, 0, z);
    params.hitAreaMeshes.get(id)?.position.set(x, 0, z);
  }
}
