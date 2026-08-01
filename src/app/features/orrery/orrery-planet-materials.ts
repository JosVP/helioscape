import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import { DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS } from './orrery-scene.config';
import type {
  OrreryDayNightLightingOptions,
  OrreryLayerMaterial,
  OrreryLayerUniforms,
  OrreryPlanetMaterial,
  OrreryPlanetUniforms,
} from './orrery-scene.types';
import {
  PLANET_DAY_NIGHT_FRAGMENT_SHADER,
  PLANET_DAY_NIGHT_VERTEX_SHADER,
  PLANET_LAYER_FRAGMENT_SHADER,
} from './orrery-shaders';
import { createSolidOrreryTexture, loadOrrerySvgTexture } from './orrery-textures';

export function createPlanetDayNightMaterial(
  planetData: PlanetData,
  options: OrreryDayNightLightingOptions = {},
): OrreryPlanetMaterial {
  const surfaceTexturePath = planetData.visual.layerTextures['surface'];
  const baseTexture = surfaceTexturePath
    ? loadOrrerySvgTexture(surfaceTexturePath, `${planetData.id}-surface`)
    : createSolidOrreryTexture('#ffffff', `${planetData.id}-base`);
  const uniforms: OrreryPlanetUniforms = {
    uBaseTexture: { value: baseTexture },
    uHasBaseTexture: { value: surfaceTexturePath !== undefined },
    uBaseColor: { value: new THREE.Color(planetData.visual.baseColor) },
    uTintColor: { value: new THREE.Color('#ffffff') },
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
    uLitBrightness: {
      value: options.litSideBrightness ?? DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.litSideBrightness,
    },
    uShadowOpacity: {
      value:
        options.darkSideShadowOpacity ??
        DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.darkSideShadowOpacity,
    },
    uShadowTint: {
      value: new THREE.Color(
        options.darkSideShadowTint ?? DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.darkSideShadowTint,
      ),
    },
    uTerminatorSoftness: {
      value:
        options.terminatorSoftness ??
        DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.terminatorSoftness,
    },
    uLightingEnabled: { value: options.enabled ?? DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.enabled },
    uFocusOpacity: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PLANET_DAY_NIGHT_VERTEX_SHADER,
    fragmentShader: PLANET_DAY_NIGHT_FRAGMENT_SHADER,
    transparent: true,
  }) as OrreryPlanetMaterial;
  material.name = `${planetData.id}-day-night-material`;
  return material;
}

export function createPlanetLayerMaterial(
  planetId: string,
  key: string,
  texturePath: string,
  options: OrreryDayNightLightingOptions = {},
): OrreryLayerMaterial {
  const isCityLights = key === 'cityLights';
  const uniforms: OrreryLayerUniforms = {
    uLayerTexture: { value: loadOrrerySvgTexture(texturePath, `${planetId}-${key}`) },
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
    uOpacity: { value: 1 },
    uLitBrightness: {
      value: options.litSideBrightness ?? DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.litSideBrightness,
    },
    uShadowOpacity: {
      value:
        options.darkSideShadowOpacity ??
        DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.darkSideShadowOpacity,
    },
    uTerminatorSoftness: {
      value:
        options.terminatorSoftness ??
        DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.terminatorSoftness,
    },
    uLayerIntensity: {
      value: isCityLights
        ? (options.cityLightsIntensity ?? DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.cityLightsIntensity)
        : 1,
    },
    uNightOnly: { value: isCityLights },
    uLightingEnabled: { value: options.enabled ?? DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS.enabled },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PLANET_DAY_NIGHT_VERTEX_SHADER,
    fragmentShader: PLANET_LAYER_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
  }) as OrreryLayerMaterial;
  material.name = `${planetId}-${key}-layer-material`;
  if (isCityLights) material.blending = THREE.AdditiveBlending;
  return material;
}
