import * as THREE from 'three';
import type { PlanetSurfaceMaterial } from '@app/shared/rendering/planet-surface.types';
import type { ColonizationSurfaceResource } from './orrery-colonization-surface.model';

export function getColonizationNightFactor(sunAmount: number, softness: number,
  lightingOverride: number): number {
  if (lightingOverride >= 0) return 1 - THREE.MathUtils.clamp(lightingOverride, 0, 1);
  return 1 - THREE.MathUtils.smoothstep(sunAmount, -Math.max(softness, 0.001),
    Math.max(softness, 0.001));
}

/** Reflect rotation every frame, even when no simulation year or population changed. */
export function updateColonizationNightLights(parent: THREE.Mesh, material: PlanetSurfaceMaterial,
  surfaces: ReadonlyMap<string, Pick<ColonizationSurfaceResource,
    'group' | 'lightMaterials' | 'lightIntensity' | 'reveal'>>): void {
  const rotation = parent.getWorldQuaternion(new THREE.Quaternion());
  const sun = material.uniforms.uSunDirection.value;
  for (const resource of surfaces.values()) {
    const direction = resource.group.position.clone().normalize().applyQuaternion(rotation);
    const night = material.uniforms.uLightingEnabled.value
      ? getColonizationNightFactor(direction.dot(sun), material.uniforms.uTerminatorSoftness.value,
        material.uniforms.uLightingOverride.value) : 0;
    for (const lights of resource.lightMaterials) {
      lights.opacity = resource.lightIntensity * resource.reveal * night;
    }
  }
}
