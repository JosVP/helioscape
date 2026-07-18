import type { PlanetData } from '@app/core/models';
import * as THREE from 'three';
import type {
  OrreryAtmosphereGlowConfig,
  OrreryAtmosphereGlowObject,
  PlanetOrreryConfig,
} from './orrery-scene.types';
import {
  createOrreryCanvas,
  drawBodyRimGlowTexture,
  getOrreryCanvasContext,
} from './orrery-textures';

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

  const textureSize = 256;
  const canvas = createOrreryCanvas(textureSize, textureSize);
  const context = getOrreryCanvasContext(canvas);
  if (context) drawBodyRimGlowTexture(context, textureSize, true, Math.max(0, options.thickness));

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.name = `${planetData.id}-atmosphere-glow-texture`;
  const material = new THREE.SpriteMaterial({
    map: texture,
    color: new THREE.Color(resolveOrreryGlowColor(planetData)),
    transparent: true,
    opacity: staticIntensity * options.intensity,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  material.name = `${planetData.id}-atmosphere-glow-material`;
  const sprite = new THREE.Sprite(material);
  sprite.name = `${planetData.id}-atmosphere-glow`;
  const glowScale = config.visualRadius * 2.5;
  sprite.scale.set(glowScale, glowScale, 1);
  sprite.renderOrder = 18;
  sprite.userData = { planetId: planetData.id, layerKey: 'atmosphereGlow' };
  scene.add(sprite);

  return { planetId: planetData.id, sprite, material, texture, staticIntensity };
}

function resolveOrreryGlowColor(planetData: PlanetData): string {
  const staticGlowColor = planetData.visual.atmosphereGlow?.color;
  if (staticGlowColor && staticGlowColor !== '#000000') return staticGlowColor;
  if (planetData.initialState.atmosphereColor !== '#000000') return planetData.initialState.atmosphereColor;
  return planetData.visual.baseColor;
}
