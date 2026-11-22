import * as THREE from 'three';
import { createOrreryCanvas, getOrreryCanvasContext } from './orrery-textures';
import { ATMOSPHERE_RIM_PROFILE, sampleAtmosphereRimAlpha } from './orrery-atmosphere-rim-profile';

export function createAtmosphereRimTexture(
  textureSize: number,
  thickness: number
): THREE.CanvasTexture {
  const canvas = createOrreryCanvas(textureSize, textureSize);
  const context = getOrreryCanvasContext(canvas);
  if (context) drawAtmosphereRim(context, textureSize, thickness);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.name = 'atmosphere-rim-texture';
  return texture;
}

function drawAtmosphereRim(
  context: CanvasRenderingContext2D,
  textureSize: number,
  thickness: number
): void {
  const center = textureSize / 2;
  const radius = textureSize * ATMOSPHERE_RIM_PROFILE.radiusFraction;
  const image = context.createImageData(textureSize, textureSize);
  const widthScale = Math.sqrt(Math.min(Math.max(0, thickness), 4));
  const innerRadiusSquared = (radius * (1 - ATMOSPHERE_RIM_PROFILE.innerWidth * 3 * widthScale)) ** 2;
  const outerRadiusSquared = (radius * (1 + ATMOSPHERE_RIM_PROFILE.outerWidth * 3 * widthScale)) ** 2;
  for (let y = 0; y < textureSize; y += 1) {
    for (let x = 0; x < textureSize; x += 1) {
      const dx = x + 0.5 - center;
      const dy = y + 0.5 - center;
      const distanceSquared = dx * dx + dy * dy;
      // Rasterise only the narrow annulus; avoid expensive profile sampling across the empty face.
      if (distanceSquared < innerRadiusSquared || distanceSquared > outerRadiusSquared) continue;
      const distance = Math.sqrt(distanceSquared);
      // The frame rotates this bright top edge toward the projected Sun.
      const sunFacingAmount = distance > 0 ? -dy / distance : 0;
      const alpha = sampleAtmosphereRimAlpha(distance / radius, sunFacingAmount, thickness);
      const offset = (y * textureSize + x) * 4;
      image.data[offset] = 255;
      image.data[offset + 1] = 255;
      image.data[offset + 2] = 255;
      image.data[offset + 3] = Math.round(alpha * 255);
    }
  }
  context.putImageData(image, 0, 0);
}
