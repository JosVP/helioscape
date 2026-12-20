import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { updatePlanetSurfaceRegionMask, updatePlanetSurfaceRegionOverlay }
  from './planet-region-mask-binding';
import { createPlanetRegionMaskTexture } from './planet-region-mask-texture';
import type { PlanetSurfaceMaterial } from './planet-surface.types';

describe('planet region mask texture', () => {
  it('uses detached, nearest-filtered, non-colour data with seam wrapping', () => {
    const source = { width: 2, height: 1, data: new Uint8Array([1, 0, 0, 255, 0, 0, 255, 255]) };
    const texture = createPlanetRegionMaskTexture(source);
    source.data.fill(0);
    expect(texture.image.data).toEqual(new Uint8Array([1, 0, 0, 255, 0, 0, 255, 255]));
    expect(texture.colorSpace).toBe(THREE.NoColorSpace);
    expect(texture.magFilter).toBe(THREE.NearestFilter);
    expect(texture.minFilter).toBe(THREE.NearestFilter);
    expect(texture.wrapS).toBe(THREE.RepeatWrapping);
    expect(texture.wrapT).toBe(THREE.ClampToEdgeWrapping);
    expect(texture.flipY).toBe(false);
    expect(texture.generateMipmaps).toBe(false);
    texture.dispose();
  });

  it('rejects dimensions beyond the baseline supported GPU texture size', () => {
    expect(() => createPlanetRegionMaskTexture({ width: 2049, height: 1,
      data: new Uint8Array(2049 * 4) })).toThrow('Invalid packed region mask texture data');
  });

  it('replaces and releases material-owned textures, then restores its neutral texture', () => {
    const { material, baseTexture, initialTexture } = makeMaterial();
    const initialDispose = vi.spyOn(initialTexture, 'dispose');
    const source = { width: 1, height: 1, data: new Uint8Array([1, 0, 255, 255]) };
    updatePlanetSurfaceRegionMask(material, source);
    const bound = material.uniforms.uRegionMaskTexture.value as THREE.DataTexture;
    const boundDispose = vi.spyOn(bound, 'dispose');
    expect(initialDispose).toHaveBeenCalledOnce();
    expect(material.uniforms.uHasRegionMask.value).toBe(true);
    expect(bound.image.data).toEqual(source.data);

    updatePlanetSurfaceRegionMask(material, null);
    expect(boundDispose).toHaveBeenCalledOnce();
    expect(material.uniforms.uRegionMaskTexture.value).toBe(baseTexture);
    expect(material.uniforms.uHasRegionMask.value).toBe(false);
    material.dispose();
    baseTexture.dispose();
  });

  it('applies validated style slots and rejects invalid values before changing uniforms', () => {
    const { material, baseTexture, initialTexture } = makeMaterial();
    const style = { enabled: true, selectedSlot: 65535, hoveredSlot: 2,
      boundaryColor: '#ffffff', selectedColor: '#ffcc44', hoveredColor: '#66ccff',
      boundaryOpacity: 0.6, boundaryWidthPixels: 1.5, selectedOpacity: 0.25, hoveredOpacity: 0.15 } as const;
    updatePlanetSurfaceRegionOverlay(material, style);
    expect(material.uniforms.uRegionOverlayEnabled.value).toBe(true);
    expect(material.uniforms.uSelectedRegionSlot.value).toBe(65535);
    expect(material.uniforms.uHoveredRegionSlot.value).toBe(2);
    expect(material.uniforms.uRegionBoundaryOpacity.value).toBe(0.6);
    expect(material.uniforms.uRegionBoundaryWidth.value).toBe(1.5);
    expect(() => updatePlanetSurfaceRegionOverlay(material, { ...style, selectedSlot: 0 }))
      .toThrow('packed 16-bit range');
    expect(() => updatePlanetSurfaceRegionOverlay(material, { ...style, hoveredOpacity: 2 }))
      .toThrow('between zero and one');
    expect(() => updatePlanetSurfaceRegionOverlay(material, { ...style, boundaryWidthPixels: 0 }))
      .toThrow('width must be positive');
    material.dispose();
    baseTexture.dispose();
    initialTexture.dispose();
  });
});

function makeMaterial(): {
  readonly material: PlanetSurfaceMaterial;
  readonly baseTexture: THREE.Texture;
  readonly initialTexture: THREE.Texture;
} {
  const baseTexture = new THREE.Texture();
  const initialTexture = new THREE.Texture();
  const material = new THREE.ShaderMaterial({ uniforms: {
    uBaseTexture: { value: baseTexture },
    uRegionMaskTexture: { value: initialTexture },
    uHasRegionMask: { value: false },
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
  } }) as PlanetSurfaceMaterial;
  return { material, baseTexture, initialTexture };
}
