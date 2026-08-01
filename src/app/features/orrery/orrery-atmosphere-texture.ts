import * as THREE from 'three';
import { createOrreryCanvas, getOrreryCanvasContext } from './orrery-textures';

export interface AtmosphereBoxShadowLayer {
  readonly inset: boolean;
  readonly offsetY: number;
  readonly blur: number;
  readonly spread: number;
  readonly opacity: number;
}

export const ATMOSPHERE_BOX_SHADOWS: readonly AtmosphereBoxShadowLayer[] = [
  { inset: true, offsetY: 14, blur: 15, spread: -4, opacity: 0.85 },
  { inset: true, offsetY: 35, blur: 40, spread: -10, opacity: 0.6 },
  { inset: false, offsetY: -10, blur: 30, spread: 2, opacity: 0.4 },
];

export function createAtmosphereBoxShadowTexture(
  textureSize: number,
  thickness: number
): THREE.CanvasTexture {
  const canvas = createOrreryCanvas(textureSize, textureSize);
  const context = getOrreryCanvasContext(canvas);
  if (context) drawAtmosphereBoxShadows(context, textureSize, thickness);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.name = 'atmosphere-box-shadow-texture';
  return texture;
}

function drawAtmosphereBoxShadows(
  context: CanvasRenderingContext2D,
  textureSize: number,
  thickness: number
): void {
  const center = textureSize / 2;
  const radius = textureSize * 0.4;
  const unit = (radius * 2) / 300;
  const blurScale = Math.sqrt(Math.max(0.1, thickness));
  context.clearRect(0, 0, textureSize, textureSize);

  for (const layer of ATMOSPHERE_BOX_SHADOWS.slice().reverse()) {
    const color = `rgba(255, 255, 255, ${layer.opacity})`;
    const offsetY = layer.offsetY * unit;
    const blur = layer.blur * unit * blurScale;
    const spread = layer.spread * unit;
    if (layer.inset) {
      drawInsetShadow(context, center, radius, offsetY, blur, spread, color);
    } else {
      drawOuterShadow(context, center, radius, offsetY, blur, spread, color);
    }
  }
}

function drawOuterShadow(
  context: CanvasRenderingContext2D,
  center: number,
  radius: number,
  offsetY: number,
  blur: number,
  spread: number,
  color: string
): void {
  const effectiveBlur = blur + Math.max(0, spread) * 2;
  context.save();
  setShadow(context, offsetY, effectiveBlur, color);
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.globalCompositeOperation = 'destination-out';
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawInsetShadow(
  context: CanvasRenderingContext2D,
  center: number,
  radius: number,
  offsetY: number,
  blur: number,
  spread: number,
  color: string
): void {
  const canvasSize = center * 2;
  context.save();
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.clip();
  setShadow(context, offsetY, blur, color);
  context.beginPath();
  context.rect(-canvasSize, -canvasSize, canvasSize * 3, canvasSize * 3);
  context.arc(center, center, radius - spread, 0, Math.PI * 2, true);
  context.fill('evenodd');
  context.restore();
}

function setShadow(
  context: CanvasRenderingContext2D,
  offsetY: number,
  blur: number,
  color: string
): void {
  context.fillStyle = '#ffffff';
  context.shadowColor = color;
  context.shadowBlur = blur;
  context.shadowOffsetY = offsetY;
}
