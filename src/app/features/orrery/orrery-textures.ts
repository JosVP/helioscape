import * as THREE from 'three';

export function createOrreryCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function getOrreryCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    return canvas.getContext('2d');
  } catch {
    return null;
  }
}

export function createSolidOrreryTexture(color: string, label: string): THREE.CanvasTexture {
  const canvas = createOrreryCanvas(1, 1);
  const context = getOrreryCanvasContext(canvas);
  if (context) {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.name = `${label}-fallback-texture`;
  return texture;
}

export function loadOrrerySvgTexture(texturePath: string, label: string): THREE.Texture {
  const texture = new THREE.TextureLoader().load(texturePath);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  texture.name = `${label}-svg-texture`;
  return texture;
}

export function drawBodyRimGlowTexture(
  context: CanvasRenderingContext2D,
  textureSize: number,
  directional: boolean,
  thickness = 0.08
): void {
  const center = textureSize / 2;
  const bodyRadius = textureSize * 0.4;
  const thicknessAmount = Math.max(0, thickness);
  const spreadMultiplier = 1 + Math.log10(1 + thicknessAmount) * 1.35;
  const outerSpread = textureSize * 0.032 * spreadMultiplier;
  const innerSpread = textureSize * 0.024 * spreadMultiplier;

  context.clearRect(0, 0, textureSize, textureSize);

  const imageData = context.createImageData(textureSize, textureSize);
  const pixels = imageData.data;
  const edgeSpread = textureSize * 0.014;
  const angularFloor = -0.98;

  for (let y = 0; y < textureSize; y += 1) {
    for (let x = 0; x < textureSize; x += 1) {
      const dx = x + 0.5 - center;
      const dy = y + 0.5 - center;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const signedDistance = distance - bodyRadius;
      const outerAlpha =
        signedDistance >= 0 ? Math.exp(-Math.pow(signedDistance / outerSpread, 2)) * 0.48 : 0;
      const innerAlpha =
        signedDistance <= 0 ? Math.exp(-Math.pow(signedDistance / innerSpread, 2)) * 0.24 : 0;
      const edgeAlpha = Math.exp(-Math.pow(Math.abs(signedDistance) / edgeSpread, 2)) * 0.18;
      const sunFacingAmount = distance === 0 ? 1 : dx / distance;
      const angularProgress = Math.max(
        0,
        Math.min(1, (sunFacingAmount - angularFloor) / (1 - angularFloor))
      );
      const smoothAngularProgress = angularProgress * angularProgress * (3 - 2 * angularProgress);
      const angularFade = directional ? Math.pow(smoothAngularProgress, 1.25) : 1;
      const alpha = Math.min(1, (outerAlpha + innerAlpha + edgeAlpha) * angularFade);
      const offset = (y * textureSize + x) * 4;

      pixels[offset] = 255;
      pixels[offset + 1] = 255;
      pixels[offset + 2] = 255;
      pixels[offset + 3] = Math.round(alpha * 255);
    }
  }

  context.putImageData(imageData, 0, 0);
}

export function drawSunShineTexture(context: CanvasRenderingContext2D, textureSize: number): void {
  const center = textureSize / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.18, 'rgba(255, 255, 255, 0.82)');
  gradient.addColorStop(0.36, 'rgba(255, 255, 255, 0.42)');
  gradient.addColorStop(0.68, 'rgba(255, 255, 255, 0.14)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  context.clearRect(0, 0, textureSize, textureSize);
  context.fillStyle = gradient;
  context.fillRect(0, 0, textureSize, textureSize);
}
