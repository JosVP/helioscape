import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import type {
  OrreryAtmosphereMaterial,
  OrreryAtmosphereGlowConfig,
  OrreryAtmosphereGlowObject,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import { ATMOSPHERE_GLOW_FRAGMENT_SHADER, ATMOSPHERE_GLOW_VERTEX_SHADER } from './orrery-shaders';
import { createAtmosphereRimTexture } from './orrery-atmosphere-texture';
import { ORRERY_ATMOSPHERE_GLOW_TRANSFORM } from './orrery-scene.config';
import { updateOrreryAtmosphereColor } from './orrery-atmosphere-color';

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

  const texture = createAtmosphereRimTexture(
    options.textureSize ?? 1024,
    Math.max(0, options.thickness)
  );
  texture.name = `${planetData.id}-atmosphere-rim-texture`;
  const glowColor = new THREE.Color();
  updateOrreryAtmosphereColor(glowColor, planetData);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uGlowTexture: { value: texture },
      uColor: { value: glowColor },
      uOpacity: { value: 0 },
      uFocusOpacity: { value: 1 },
      uSphereCenterView: { value: new THREE.Vector3() },
      uSphereRadius: { value: config.visualRadius },
      uPerspective: { value: true },
    },
    vertexShader: ATMOSPHERE_GLOW_VERTEX_SHADER,
    fragmentShader: ATMOSPHERE_GLOW_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    // Light is additive again, but its narrow profile cannot wash across the planet's face.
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
