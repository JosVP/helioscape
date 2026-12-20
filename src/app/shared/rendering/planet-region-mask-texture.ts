import * as THREE from 'three';

export interface PlanetRegionMaskTextureData {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

export const MAX_PLANET_REGION_MASK_SLOT = 0xffff;
export const MAX_PLANET_REGION_MASK_DIMENSION = 2048;

export function createPlanetRegionMaskTexture(source: PlanetRegionMaskTextureData): THREE.DataTexture {
  const byteLength = source.width * source.height * 4;
  if (!Number.isSafeInteger(source.width) || source.width < 1 ||
      source.width > MAX_PLANET_REGION_MASK_DIMENSION ||
      !Number.isSafeInteger(source.height) || source.height < 1 ||
      source.height > MAX_PLANET_REGION_MASK_DIMENSION ||
      !Number.isSafeInteger(byteLength) || source.data.length !== byteLength) {
    throw new TypeError('Invalid packed region mask texture data');
  }
  const texture = new THREE.DataTexture(source.data.slice(), source.width, source.height,
    THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.NoColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
