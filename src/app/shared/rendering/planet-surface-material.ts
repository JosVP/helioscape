import type { PlanetData, PlanetState } from '@app/core/models';
import * as THREE from 'three';
import { PLANET_AXIS_SPIN_SPEED_FACTOR } from '@app/features/orrery/orrery-scene.config';
import { createSolidOrreryTexture, loadOrrerySvgTexture } from '@app/features/orrery/orrery-textures';
import { PLANET_SURFACE_FRAGMENT_SHADER, PLANET_SURFACE_VERTEX_SHADER } from './planet-surface-shaders';
import type { PlanetSurfaceMaterial, PlanetSurfaceUniforms } from './planet-surface.types';
import { DEFAULT_PLANET_SURFACE_LIGHTING as LIGHTING } from './planet-surface-lighting.config';
import { updatePlanetSunlitGlow } from './planet-sunlit-glow';
import { PLANET_SUNLIT_GLOW } from './planet-sunlit-glow.config';

const BASE_FRAME_MS = 1000 / 60;
const FULL_ROTATION_RADIANS = Math.PI * 2;

export interface PlanetSurfaceMaterialOptions {
  readonly lightingEnabled?: boolean;
  readonly litSideBrightness?: number;
  readonly darkSideShadowOpacity?: number;
  readonly darkSideShadowTint?: string;
  readonly terminatorSoftness?: number;
}

export interface PlanetLayerOpacities {
  readonly water: number;
  readonly green: number;
  readonly lava: number;
  readonly cloud: number;
  readonly cityLights: number;
}

export function createPlanetSurfaceMaterial(
  planet: PlanetData,
  options: PlanetSurfaceMaterialOptions = {},
): PlanetSurfaceMaterial {
  const textures = planet.visual.layerTextures;
  const fallback = createSolidOrreryTexture('rgba(0, 0, 0, 0)', `${planet.id}-transparent`);
  const loadLayer = (key: string): THREE.Texture => {
    const path = textures[key];
    return path ? loadOrrerySvgTexture(path, `${planet.id}-${key}`) : fallback.clone();
  };
  const surfacePath = textures['surface'];
  const uniforms: PlanetSurfaceUniforms = {
    uBaseTexture: { value: surfacePath ? loadLayer('surface') : fallback.clone() },
    uHasBaseTexture: { value: surfacePath !== undefined },
    uWaterTexture: { value: loadLayer('water') },
    uHasWaterTexture: { value: textures['water'] !== undefined },
    uWaterOpacity: { value: 0 },
    uOceanAtlas: { value: false },
    uOceanBaseline: { value: false },
    uOceanFull: { value: false },
    uOceanPoints: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 2)) },
    uGreenTexture: { value: loadLayer('green') },
    uHasGreenTexture: { value: textures['green'] !== undefined },
    uGreenOpacity: { value: 0 },
    uLavaTexture: { value: loadLayer('lava') },
    uHasLavaTexture: { value: textures['lava'] !== undefined },
    uLavaOpacity: { value: 0 },
    uCloudTexture: { value: loadLayer('cloud') },
    uHasCloudTexture: { value: textures['cloud'] !== undefined },
    uCloudOpacity: { value: 0 },
    uCloudOffset: { value: 0 },
    uCityLightsTexture: { value: loadLayer('cityLights') },
    uHasCityLightsTexture: { value: textures['cityLights'] !== undefined },
    uCityLightsIntensity: { value: 0 },
    uRegionMaskTexture: { value: fallback.clone() },
    uHasRegionMask: { value: false },
    uRegionReachTexture: { value: fallback.clone() },
    uHasRegionReach: { value: false },
    uRegionReachHeight: { value: 1 },
    uRegionOverlayEnabled: { value: false },
    uSelectedRegionSlot: { value: -1 },
    uHoveredRegionSlot: { value: -1 },
    uRegionBoundaryColor: { value: new THREE.Color() },
    uRegionSelectedColor: { value: new THREE.Color() },
    uRegionHoveredColor: { value: new THREE.Color() },
    uRegionBoundaryOpacity: { value: 0 },
    uRegionBoundaryWidth: { value: 1 },
    uRegionSelectedOpacity: { value: 0 },
    uRegionHoveredOpacity: { value: 0 },
    uBaseColor: { value: new THREE.Color(planet.visual.baseColor) },
    uTintColor: { value: new THREE.Color('#ffffff') },
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
    uLitBrightness: { value: options.litSideBrightness ?? LIGHTING.litSideBrightness },
    uShadowOpacity: { value: options.darkSideShadowOpacity ?? LIGHTING.darkSideShadowOpacity },
    uShadowTint: { value: new THREE.Color(options.darkSideShadowTint ?? LIGHTING.darkSideShadowTint) },
    uTerminatorSoftness: { value: options.terminatorSoftness ?? LIGHTING.terminatorSoftness },
    uLightingEnabled: { value: options.lightingEnabled ?? LIGHTING.enabled },
    uLightingOverride: { value: -1 },
    uColonizationLightingMix: { value: 0 },
    uFocusOpacity: { value: 1 },
    uSunlitGlowOpacity: { value: 0 },
    uSunlitGlowWidth: { value: PLANET_SUNLIT_GLOW.width },
    uSunlitGlowColor: { value: new THREE.Color() },
  };
  fallback.dispose();

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PLANET_SURFACE_VERTEX_SHADER,
    fragmentShader: PLANET_SURFACE_FRAGMENT_SHADER,
    transparent: true,
    dithering: true,
  }) as PlanetSurfaceMaterial;
  material.name = `${planet.id}-surface-material`;
  return material;
}

export function updatePlanetSurfaceMaterial(
  material: PlanetSurfaceMaterial,
  planet: PlanetData,
  state: PlanetState | undefined,
  hasTerraformingState: boolean,
  cloudTextureOffset: number,
): void {
  const visual = state?.visualParams;
  const opacities = resolvePlanetLayerOpacities(planet, state, hasTerraformingState);
  const usesAtmosphereTint =
    hasTerraformingState || planet.visual.tintSurfaceWithAtmosphere === true;
  const atmosphereTint = visual?.atmosphereColor ?? planet.initialState.atmosphereColor;
  material.uniforms.uBaseColor.value.set(planet.visual.baseColor);
  material.uniforms.uTintColor.value.set(usesAtmosphereTint ? atmosphereTint : '#ffffff');
  material.uniforms.uWaterOpacity.value = opacities.water;
  material.uniforms.uGreenOpacity.value = opacities.green;
  material.uniforms.uLavaOpacity.value = opacities.lava;
  material.uniforms.uCloudOpacity.value = opacities.cloud;
  material.uniforms.uCityLightsIntensity.value = opacities.cityLights;
  material.uniforms.uCloudOffset.value = cloudTextureOffset;
  updatePlanetSunlitGlow(material.uniforms, planet, state);
}

export function resolvePlanetLayerOpacities(
  planet: PlanetData,
  state: PlanetState | undefined,
  hasTerraformingState: boolean,
): PlanetLayerOpacities {
  const visual = state?.visualParams;
  const isEarth = planet.id === 'earth';
  const phaseLayersEnabled = isEarth || hasTerraformingState;
  const hasWater = (state?.waterCoveragePercent ?? planet.initialState.waterCoveragePercent ?? 0) > 0;
  const hasVegetation = (state?.vegetationCoveragePercent ?? (isEarth ? 60 : 0)) > 0;
  const hasPopulation = (state?.population ?? 0) > 0;
  return {
    water: phaseLayersEnabled && hasWater ? visual?.waterOpacity ?? 0 : 0,
    green: phaseLayersEnabled && hasVegetation ? visual?.greenOpacity ?? 0 : 0,
    lava: phaseLayersEnabled ? visual?.lavaOpacity ?? 0 : 0,
    cloud: visual?.cloudOpacity ?? planet.initialState.cloudOpacity,
    cityLights: phaseLayersEnabled && (isEarth || hasPopulation)
      ? visual?.cityLightsIntensity ?? 0 : 0,
  };
}

export function getCloudTextureOffset(visualElapsedMs: number, speed: number): number {
  // Cloud speeds are authored in radians per 60 Hz frame, unlike scaled orrery axis speeds.
  return -(speed * (visualElapsedMs / BASE_FRAME_MS)) / FULL_ROTATION_RADIANS;
}

export function getPlanetRotationRadians(
  visualElapsedMs: number,
  planet: PlanetData,
  state: PlanetState | undefined,
): number {
  const speed = state?.visualParams.axisSpinSpeed ?? planet.initialState.axisSpinSpeed;
  return getRotationRadians(visualElapsedMs, speed, 1);
}

function getRotationRadians(elapsedMs: number, speed: number, direction: number): number {
  return direction * speed * PLANET_AXIS_SPIN_SPEED_FACTOR * (elapsedMs / BASE_FRAME_MS);
}
