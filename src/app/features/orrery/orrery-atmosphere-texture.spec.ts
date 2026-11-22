// @vitest-environment jsdom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createAtmosphereRimTexture } from './orrery-atmosphere-texture';

describe('atmosphere rim rasterisation', () => {
  it('uploads a medium-width transparent-centred halo with its bright edge at the top', () => {
    const size = 250;
    const image: ImageData = {
      data: new Uint8ClampedArray(size * size * 4), width: size, height: size, colorSpace: 'srgb',
    };
    const putImageData = vi.fn();
    const context = { createImageData: vi.fn().mockReturnValue(image), putImageData };
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(context as unknown as CanvasRenderingContext2D);
    let texture: THREE.CanvasTexture | undefined;
    try {
      texture = createAtmosphereRimTexture(size, 1);
      const alphaAt = (x: number, y: number): number => image.data[(y * size + x) * 4 + 3];
      expect(putImageData).toHaveBeenCalledWith(image, 0, 0);
      expect(alphaAt(125, 125)).toBe(0);
      expect(alphaAt(125, 40)).toBe(0);
      expect(alphaAt(125, 24)).toBeGreaterThan(100);
      // 3.5 pixels outside the 100-pixel body radius: visible glow, not just a hairline.
      expect(alphaAt(125, 21)).toBeGreaterThan(50);
      expect(alphaAt(125, 31)).toBeLessThan(1);
      expect(alphaAt(125, 24)).toBeGreaterThan(alphaAt(125, 225) * 5);
      expect(alphaAt(125, 5)).toBe(0);
      expect(texture.name).toBe('atmosphere-rim-texture');
      expect(texture.magFilter).toBe(THREE.LinearFilter);
      expect(texture.generateMipmaps).toBe(true);
    } finally {
      texture?.dispose();
      getContext.mockRestore();
    }
  });
});