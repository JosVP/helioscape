import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryAtmosphereGlowObject, OrreryVisualEffectsConfig } from './orrery-scene.types';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';
import { updateOrreryAtmosphereColor } from './orrery-atmosphere-color';
import { getPlanetAtmospherePressureGain } from '@app/shared/rendering/planet-atmosphere-pressure';

export interface OrreryAtmosphereFrameParams {
  readonly x: number;
  readonly z: number;
  readonly planetPosition?: THREE.Vector3;
  readonly camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  readonly configRadius: number;
  readonly staticPlanet: PlanetData;
  readonly atmospherePressure: number;
  readonly visualParams: PlanetVisualParams | undefined;
  readonly atmosphereGlow: OrreryAtmosphereGlowObject;
  readonly visualEffectsConfig: OrreryVisualEffectsConfig;
  readonly glowWorldPosition: THREE.Vector3;
  readonly glowSunWorldPosition: THREE.Vector3;
  readonly glowScreenPosition: THREE.Vector3;
  readonly glowSunScreenPosition: THREE.Vector3;
}

export function updateOrreryAtmosphereGlow(params: OrreryAtmosphereFrameParams): void {
  const {
    x,
    z,
    planetPosition,
    camera,
    configRadius,
    staticPlanet,
    atmospherePressure,
    visualParams,
    atmosphereGlow,
    visualEffectsConfig,
    glowWorldPosition,
    glowSunWorldPosition,
    glowScreenPosition,
    glowSunScreenPosition,
  } = params;

  if (planetPosition) glowWorldPosition.copy(planetPosition);
  else glowWorldPosition.set(x, 0, z);
  const uniforms = atmosphereGlow.material.uniforms;
  uniforms.uSphereCenterView.value.copy(glowWorldPosition).applyMatrix4(camera.matrixWorldInverse);
  uniforms.uSphereRadius.value = configRadius;
  uniforms.uPerspective.value = camera instanceof THREE.PerspectiveCamera;

  const glowScale = fitOrreryAtmosphereToSilhouette(camera, configRadius, glowWorldPosition);
  atmosphereGlow.mesh.position.copy(glowWorldPosition);
  if (camera instanceof THREE.PerspectiveCamera) {
    atmosphereGlow.mesh.up.copy(camera.up);
    atmosphereGlow.mesh.lookAt(camera.position);
  } else atmosphereGlow.mesh.quaternion.copy(camera.quaternion);
  // Project sunlight onto the tangent plane, not the camera-facing billboard basis.
  glowSunWorldPosition.set(-x, 0, -z);
  glowScreenPosition.set(1, 0, 0).applyQuaternion(atmosphereGlow.mesh.quaternion);
  glowSunScreenPosition.set(0, 1, 0).applyQuaternion(atmosphereGlow.mesh.quaternion);
  const sunX = glowSunWorldPosition.dot(glowScreenPosition);
  const sunY = glowSunWorldPosition.dot(glowSunScreenPosition);
  if (sunX * sunX + sunY * sunY > Number.EPSILON) {
    atmosphereGlow.mesh.rotateZ(Math.atan2(sunY, sunX) - Math.PI / 2);
  }
  atmosphereGlow.mesh.scale.set(glowScale, glowScale, 1);
  // Per-fragment depth handles partial Sun/planet occlusion without whole-glow popping.
  atmosphereGlow.mesh.visible = atmospherePressure > 0;
  updateOrreryAtmosphereColor(uniforms.uColor.value, staticPlanet, visualParams);

  atmosphereGlow.material.uniforms.uOpacity.value = resolveOrreryAtmosphereOpacity(
    atmosphereGlow.staticIntensity,
    visualEffectsConfig.atmosphereGlow.intensity,
    atmospherePressure
  );
}

/** Places the sphere's tangent-contour circle; face it toward the camera position, not its axis. */
export function fitOrreryAtmosphereToSilhouette(
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  planetRadius: number,
  atmospherePosition: THREE.Vector3
): number {
  const baseScale = planetRadius * ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale;
  if (!(camera instanceof THREE.PerspectiveCamera)) return baseScale;

  const distanceSquared = atmospherePosition.distanceToSquared(camera.position);
  if (distanceSquared <= planetRadius * planetRadius) return baseScale;
  const tangentFactor = 1 - (planetRadius * planetRadius) / distanceSquared;
  atmospherePosition.lerp(camera.position, 1 - tangentFactor);
  return baseScale * Math.sqrt(tangentFactor);
}

/** Rotates the texture's authored bright top edge toward the projected Sun. */
export function resolveOrreryAtmosphereRotation(
  planetX: number,
  planetZ: number,
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera
): number | null {
  const orbitalRadius = Math.hypot(planetX, planetZ);
  if (orbitalRadius <= Number.EPSILON) return null;

  const sunDirectionX = -planetX / orbitalRadius;
  const sunDirectionZ = -planetZ / orbitalRadius;
  const cameraWorldMatrix = camera.matrixWorld.elements;
  const screenDirectionX =
    sunDirectionX * cameraWorldMatrix[0] + sunDirectionZ * cameraWorldMatrix[2];
  const screenDirectionY =
    sunDirectionX * cameraWorldMatrix[4] + sunDirectionZ * cameraWorldMatrix[6];
  if (screenDirectionX * screenDirectionX + screenDirectionY * screenDirectionY <= Number.EPSILON) {
    return null;
  }
  return Math.atan2(screenDirectionY, screenDirectionX) - Math.PI / 2;
}

export function resolveOrreryAtmosphereOpacity(
  staticIntensity: number,
  globalIntensity: number,
  atmospherePressure: number
): number {
  if (!(atmospherePressure > 0)) return 0;
  const staticGain = Math.min(1, Math.max(0, staticIntensity));
  const globalGain = Math.min(1.25, Math.log2(1 + Math.max(0, globalIntensity)) * 0.5);
  const pressureGain = getPlanetAtmospherePressureGain(atmospherePressure);
  return staticGain * globalGain * pressureGain;
}

