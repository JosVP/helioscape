export interface TextureUv {
  readonly u: number;
  readonly v: number;
}

export function geographicPositionToSphereUv(longitude: number, latitude: number): TextureUv {
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) ||
      longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    throw new RangeError('Geographic coordinate is outside the supported longitude/latitude range');
  }
  return { u: wrapUnit(0.25 + longitude / 360), v: (latitude + 90) / 180 };
}

/** Maps Three.js SphereGeometry UVs to longitude-major texture coordinates. */
export function sphereUvToRegionMaskUv(u: number, v: number): TextureUv | null {
  if (!Number.isFinite(u) || !Number.isFinite(v) || v < 0 || v > 1) return null;
  return { u: wrapUnit(u + 0.25), v };
}

export function getRegionMaskPixelIndex(u: number, v: number,
  width: number, height: number): number | null {
  const maskUv = sphereUvToRegionMaskUv(u, v);
  if (!maskUv || !Number.isSafeInteger(width) || width < 1 ||
      !Number.isSafeInteger(height) || height < 1 ||
      !Number.isSafeInteger(width * height)) return null;
  const x = Math.min(width - 1, Math.floor(maskUv.u * width));
  const y = Math.min(height - 1, Math.floor(maskUv.v * height));
  return y * width + x;
}

export function wrapUnit(value: number): number {
  return ((value % 1) + 1) % 1;
}
