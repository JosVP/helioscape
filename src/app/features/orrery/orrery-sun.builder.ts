import * as THREE from 'three';
import { ORRERY_ASSET_PATHS } from './orrery-scene.config';
import type {
  OrrerySunGlowConfig,
  OrrerySunGlowObjects,
  OrrerySunShineConfig,
  OrrerySunShineObjects,
  SunObjects,
} from './orrery-scene.types';
import {
  createOrreryCanvas,
  drawBodyRimGlowTexture,
  drawSunShineTexture,
  getOrreryCanvasContext,
  loadOrrerySvgTexture,
} from './orrery-textures';

export function buildSun(scene: THREE.Scene): SunObjects {
  const sunGeo = new THREE.SphereGeometry(1.2, 32, 32);
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: loadOrrerySvgTexture(ORRERY_ASSET_PATHS.sunTexture, 'sun'),
    transparent: true,
    toneMapped: false,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.name = 'orrery-sun';
  scene.add(sunMesh);

  const dysonGeo = new THREE.SphereGeometry(1.6, 32, 32);
  const dysonMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    transparent: true,
    opacity: 0,
    wireframe: true,
    depthWrite: false,
  });
  const dysonMesh = new THREE.Mesh(dysonGeo, dysonMat);
  dysonMesh.name = 'orrery-dyson-shell';
  scene.add(dysonMesh);

  return { dysonMaterial: dysonMat };
}

export function buildSunGlow(
  scene: THREE.Scene,
  options: OrrerySunGlowConfig
): OrrerySunGlowObjects | null {
  if (!options.enabled || options.intensity <= 0 || options.size <= 0 || options.color === '') return null;

  const textureSize = Math.max(16, Math.floor(options.textureSize ?? 256));
  const canvas = createOrreryCanvas(textureSize, textureSize);
  const context = getOrreryCanvasContext(canvas);
  if (context) drawBodyRimGlowTexture(context, textureSize, false);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.name = 'sun-glow-texture';
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: options.intensity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  material.name = 'sun-glow-material';
  const sprite = new THREE.Sprite(material);
  sprite.name = 'sun-glow-sprite';
  sprite.scale.set(options.size, options.size, 1);
  sprite.renderOrder = 20;
  scene.add(sprite);

  return { sprite, material, texture };
}

export function buildSunShine(
  scene: THREE.Scene,
  options: OrrerySunShineConfig
): OrrerySunShineObjects | null {
  if (!options.enabled || options.intensity <= 0 || options.size <= 0 || options.color === '') return null;

  const textureSize = Math.max(16, Math.floor(options.textureSize ?? 512));
  const canvas = createOrreryCanvas(textureSize, textureSize);
  const context = getOrreryCanvasContext(canvas);
  if (context) drawSunShineTexture(context, textureSize);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.name = 'sun-shine-texture';
  const material = new THREE.SpriteMaterial({
    map: texture,
    color: new THREE.Color(options.color),
    transparent: true,
    opacity: options.intensity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  material.name = 'sun-shine-material';
  const sprite = new THREE.Sprite(material);
  sprite.name = 'sun-shine-sprite';
  sprite.scale.set(options.size, options.size, 1);
  sprite.renderOrder = 17;
  scene.add(sprite);

  return { sprite, material, texture };
}
