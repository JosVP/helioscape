import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { PlanetSurfaceMaterial } from './planet-surface.types';
import { requestOceanAtlas, resetOceanAtlas } from './planet-ocean-texture';
import { disposeOrreryMaterial } from '@app/features/orrery/orrery-disposal';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ocean texture ownership', () => {
  it('commits completed atlases on a frame and disposes both atlas and original', () => {
    const callbacks: Record<string, (image: HTMLImageElement) => void> = {};
    const image = { width: 1024, height: 512 } as HTMLImageElement;
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }) };
    vi.stubGlobal('document', { createElement: () => canvas });
    vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation((url, onLoad) => {
      if (onLoad) callbacks[url] = onLoad;
      return image;
    });
    const original = new THREE.Texture();
    const originalDispose = vi.spyOn(original, 'dispose');
    const surface = new THREE.ShaderMaterial({ uniforms: {
      uWaterTexture: { value: original }, uOceanAtlas: { value: false },
    } }) as PlanetSurfaceMaterial;
    expect(requestOceanAtlas(surface, 'base', '50')).toBe(false);
    callbacks['50'](image);
    callbacks['base'](image);
    expect(surface.uniforms.uWaterTexture.value).toBe(original);
    expect(requestOceanAtlas(surface, 'base', '50')).toBe(true);
    const atlas = surface.uniforms.uWaterTexture.value;
    expect(atlas.image).toMatchObject({ width: 1024, height: 2048 });
    expect(atlas.wrapS).toBe(THREE.RepeatWrapping);
    const atlasDispose = vi.spyOn(atlas, 'dispose');
    resetOceanAtlas(surface);
    expect(surface.uniforms.uWaterTexture.value).toBe(original);
    expect(requestOceanAtlas(surface, 'base', '50')).toBe(true);
    expect(surface.uniforms.uWaterTexture.value).toBe(atlas);
    disposeOrreryMaterial(surface);
    expect(originalDispose).toHaveBeenCalledOnce();
    expect(atlasDispose).toHaveBeenCalledOnce();
  });
});
