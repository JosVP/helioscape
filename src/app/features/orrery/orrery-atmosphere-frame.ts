import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryAtmosphereGlowObject, OrreryVisualEffectsConfig } from './orrery-scene.types';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';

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

export interface OrreryAtmosphereSilhouetteFit {
  readonly scale: number;
  readonly radialStretch: number;
  readonly radialAngle: number;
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

  const glowColor = resolveGlowColor(staticPlanet, visualParams);
  if (planetPosition) glowWorldPosition.copy(planetPosition);
  else glowWorldPosition.set(x, 0, z);
  glowSunWorldPosition.set(0, 0, 0);
  glowScreenPosition.copy(glowWorldPosition).project(camera);
  glowSunScreenPosition.copy(glowSunWorldPosition).project(camera);

  const screenDistanceFromSun = glowScreenPosition.distanceTo(glowSunScreenPosition);
  const planetDistanceFromCamera = camera.position.distanceTo(glowWorldPosition);
  const sunDistanceFromCamera = camera.position.distanceTo(glowSunWorldPosition);
  const overlapsSun =
    screenDistanceFromSun <
    projectedScreenRadius(camera, 1.2) + projectedScreenRadius(camera, configRadius);

  const silhouetteFit = fitOrreryAtmosphereToSilhouette(camera, configRadius, glowWorldPosition);
  atmosphereGlow.mesh.quaternion.copy(camera.quaternion);
  const rotationRadians = resolveOrreryAtmosphereRotation(x, z, camera);
  if (rotationRadians !== null) atmosphereGlow.mesh.rotateZ(rotationRadians);
  const depthScale = placeOrreryAtmosphereAtFrontDepth(camera, configRadius, glowWorldPosition);
  atmosphereGlow.mesh.position.copy(glowWorldPosition);
  atmosphereGlow.mesh.scale.set(
    silhouetteFit.scale * depthScale,
    silhouetteFit.scale * depthScale,
    1
  );
  const localRadialAngle = silhouetteFit.radialAngle - (rotationRadians ?? 0);
  atmosphereGlow.material.uniforms.uSilhouetteDirection.value.set(
    Math.cos(localRadialAngle),
    Math.sin(localRadialAngle)
  );
  atmosphereGlow.material.uniforms.uSilhouetteStretch.value = silhouetteFit.radialStretch;
  const hasAtmosphere = atmospherePressure > 0;
  atmosphereGlow.mesh.visible =
    hasAtmosphere && !(planetDistanceFromCamera > sunDistanceFromCamera && overlapsSun);
  atmosphereGlow.material.uniforms.uColor.value.set(glowColor);

  atmosphereGlow.material.uniforms.uOpacity.value = resolveOrreryAtmosphereOpacity(
    atmosphereGlow.staticIntensity,
    visualEffectsConfig.atmosphereGlow.intensity,
    atmospherePressure
  );
}

/** Places the plane at its own sphere's nearest depth so other, nearer planets can occlude it. */
export function placeOrreryAtmosphereAtFrontDepth(
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  planetRadius: number,
  atmospherePosition: THREE.Vector3
): number {
  if (camera instanceof THREE.OrthographicCamera) {
    const cameraWorldMatrix = camera.matrixWorld.elements;
    atmospherePosition.x += cameraWorldMatrix[8] * planetRadius;
    atmospherePosition.y += cameraWorldMatrix[9] * planetRadius;
    atmospherePosition.z += cameraWorldMatrix[10] * planetRadius;
    return 1;
  }

  const distance = camera.position.distanceTo(atmospherePosition);
  if (distance <= planetRadius) return 1;

  const scale = (distance - planetRadius) / distance;
  atmospherePosition.lerp(camera.position, 1 - scale);
  return scale;
}

/** Fits a camera-facing atmosphere circle to the perspective-projected sphere silhouette. */
export function fitOrreryAtmosphereToSilhouette(
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  planetRadius: number,
  atmospherePosition: THREE.Vector3
): OrreryAtmosphereSilhouetteFit {
  const baseScale = planetRadius * ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale;
  if (!(camera instanceof THREE.PerspectiveCamera)) {
    return { scale: baseScale, radialStretch: 1, radialAngle: 0 };
  }

  atmospherePosition.applyMatrix4(camera.matrixWorldInverse);
  const radialDistanceSquared =
    atmospherePosition.x * atmospherePosition.x + atmospherePosition.y * atmospherePosition.y;
  const radialAngle = Math.atan2(atmospherePosition.y, atmospherePosition.x);
  const depth = -atmospherePosition.z;
  const silhouetteDenominator = depth * depth - planetRadius * planetRadius;
  if (depth <= planetRadius || silhouetteDenominator <= Number.EPSILON) {
    atmospherePosition.applyMatrix4(camera.matrixWorld);
    return { scale: baseScale, radialStretch: 1, radialAngle };
  }

  const centerCorrection = (depth * depth) / silhouetteDenominator;
  atmospherePosition.x *= centerCorrection;
  atmospherePosition.y *= centerCorrection;
  atmospherePosition.applyMatrix4(camera.matrixWorld);
  return {
    scale: baseScale * (depth / Math.sqrt(silhouetteDenominator)),
    radialStretch: Math.sqrt(1 + radialDistanceSquared / silhouetteDenominator),
    radialAngle,
  };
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
  const staticGain = Math.min(1, Math.max(0, staticIntensity));
  const globalGain = Math.min(1.25, Math.log2(1 + Math.max(0, globalIntensity)) * 0.5);
  const pressureGain = Math.min(1, Math.pow(Math.max(0, atmospherePressure), 0.2));
  return staticGain * globalGain * pressureGain;
}

function resolveGlowColor(
  staticPlanet: PlanetData,
  visualParams: PlanetVisualParams | undefined
): string {
  const staticGlowColor = staticPlanet.visual.atmosphereGlow?.color;
  const visualGlowColor =
    visualParams?.atmosphereColor ?? staticPlanet.initialState.atmosphereColor;
  return staticGlowColor && staticGlowColor !== '#000000'
    ? staticGlowColor
    : visualGlowColor !== '#000000'
      ? visualGlowColor
      : staticPlanet.visual.baseColor;
}

function projectedScreenRadius(
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  worldRadius: number
): number {
  if (camera instanceof THREE.OrthographicCamera) {
    return worldRadius / ((camera.top - camera.bottom) * 0.5);
  }

  const distance = camera.position.length();
  const viewHalfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * distance;
  return worldRadius / viewHalfHeight;
}
