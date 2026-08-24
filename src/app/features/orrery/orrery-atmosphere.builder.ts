import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import type {
  OrreryAtmosphereMaterial,
  OrreryAtmosphereGlowConfig,
  OrreryAtmosphereGlowObject,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import { ATMOSPHERE_GLOW_FRAGMENT_SHADER, ATMOSPHERE_GLOW_VERTEX_SHADER } from './orrery-shaders';
import { createAtmosphereBoxShadowTexture } from './orrery-atmosphere-texture';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';

export function buildAtmosphereGlow(
  scene: THREE.Scene,
  planetData: PlanetData,
  config: PlanetOrreryConfig,
  options: OrreryAtmosphereGlowConfig
): OrreryAtmosphereGlowObject | null {
  const staticGlow = planetData.visual.atmosphereGlow;
  const glowIntensity = staticGlow?.intensity;
  const staticIntensity = glowIntensity !== undefined && glowIntensity > 0 ? glowIntensity : 1;
  if (!options.enabled || options.intensity <= 0) return null;

  const texture = createAtmosphereBoxShadowTexture(
    options.textureSize ?? 1024,
    Math.max(0, options.thickness)
  );
  texture.name = `${planetData.id}-atmosphere-box-shadow-texture`;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uGlowTexture: { value: texture },
      uColor: { value: new THREE.Color(resolveOrreryGlowColor(planetData)) },
      uOpacity: { value: 0 },
      uFocusOpacity: { value: 1 },
      uSilhouetteDirection: { value: new THREE.Vector2(1, 0) },
      uSilhouetteStretch: { value: 1 },
    },
    vertexShader: ATMOSPHERE_GLOW_VERTEX_SHADER,
    fragmentShader: ATMOSPHERE_GLOW_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }) as OrreryAtmosphereMaterial;
  material.name = `${planetData.id}-atmosphere-glow-material`;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = `${planetData.id}-atmosphere-glow`;
  const glowScale = config.visualRadius * ORRERY_ATMOSPHERE_GLOW_TRANSFORM.scale;
  mesh.scale.set(glowScale, glowScale, 1);
  mesh.renderOrder = 18;
  mesh.userData = { planetId: planetData.id, layerKey: 'atmosphereGlow' };
  scene.add(mesh);

  return {
    planetId: planetData.id,
    mesh,
    material,
    texture,
    staticIntensity,
  };
}

function resolveOrreryGlowColor(planetData: PlanetData): string {
  const staticGlowColor = planetData.visual.atmosphereGlow?.color;
  if (staticGlowColor && staticGlowColor !== '#000000') return staticGlowColor;
  if (planetData.initialState.atmosphereColor !== '#000000')
    return planetData.initialState.atmosphereColor;
  return planetData.visual.baseColor;
}
