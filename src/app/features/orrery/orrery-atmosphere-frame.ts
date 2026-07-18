import type { PlanetData, PlanetVisualParams } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryAtmosphereGlowObject, OrreryVisualEffectsConfig } from './orrery-scene.types';

export interface OrreryAtmosphereFrameParams {
  readonly x: number;
  readonly z: number;
  readonly camera: THREE.OrthographicCamera | THREE.PerspectiveCamera;
  readonly configRadius: number;
  readonly staticPlanet: PlanetData;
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
    camera,
    configRadius,
    staticPlanet,
    visualParams,
    atmosphereGlow,
    visualEffectsConfig,
    glowWorldPosition,
    glowSunWorldPosition,
    glowScreenPosition,
    glowSunScreenPosition,
  } = params;

  const glowColor = resolveGlowColor(staticPlanet, visualParams);
  const glowScale = configRadius * 2.5;
  glowWorldPosition.set(x, 0, z);
  glowSunWorldPosition.set(0, 0, 0);
  glowScreenPosition.copy(glowWorldPosition).project(camera);
  glowSunScreenPosition.copy(glowSunWorldPosition).project(camera);

  const screenSunAngle = Math.atan2(
    glowSunScreenPosition.y - glowScreenPosition.y,
    glowSunScreenPosition.x - glowScreenPosition.x,
  );
  const screenDistanceFromSun = glowScreenPosition.distanceTo(glowSunScreenPosition);
  const planetDistanceFromCamera = camera.position.distanceTo(glowWorldPosition);
  const sunDistanceFromCamera = camera.position.distanceTo(glowSunWorldPosition);
  const overlapsSun =
    screenDistanceFromSun < projectedScreenRadius(camera, 1.2) + projectedScreenRadius(camera, glowScale * 0.5);

  atmosphereGlow.sprite.position.copy(glowWorldPosition);
  atmosphereGlow.sprite.quaternion.copy(camera.quaternion);
  atmosphereGlow.material.rotation = screenSunAngle;
  atmosphereGlow.sprite.scale.set(glowScale, glowScale, 1);
  atmosphereGlow.sprite.visible = !(planetDistanceFromCamera > sunDistanceFromCamera && overlapsSun);
  atmosphereGlow.material.color.set(glowColor);

  const glowIntensity = Math.max(0, visualEffectsConfig.atmosphereGlow.intensity);
  atmosphereGlow.material.opacity = Math.max(0.82, atmosphereGlow.staticIntensity) * Math.log2(1 + glowIntensity);
}

function resolveGlowColor(staticPlanet: PlanetData, visualParams: PlanetVisualParams | undefined): string {
  const staticGlowColor = staticPlanet.visual.atmosphereGlow?.color;
  const visualGlowColor = visualParams?.atmosphereColor ?? staticPlanet.initialState.atmosphereColor;
  return staticGlowColor && staticGlowColor !== '#000000'
    ? staticGlowColor
    : visualGlowColor !== '#000000'
      ? visualGlowColor
      : staticPlanet.visual.baseColor;
}

function projectedScreenRadius(
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera,
  worldRadius: number,
): number {
  if (camera instanceof THREE.OrthographicCamera) {
    return worldRadius / ((camera.top - camera.bottom) * 0.5);
  }

  const distance = camera.position.length();
  const viewHalfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * distance;
  return worldRadius / viewHalfHeight;
}
