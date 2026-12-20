import type { GeographicGeometry, GeographicPosition } from '@app/core/models/colonization-geometry.model';
import { MAX_PLANET_REGION_MASK_DIMENSION, MAX_PLANET_REGION_MASK_SLOT }
  from '@app/shared/rendering/planet-region-mask-texture';
import type { PlanetRegionMaskTextureData } from '@app/shared/rendering/planet-region-mask-texture';
import { geographicPositionToSphereUv, getRegionMaskPixelIndex } from './orrery-region-mask-uv';

export const DEFAULT_REGION_MASK_WIDTH = 2048;
export const DEFAULT_REGION_MASK_HEIGHT = 1024;

export interface RegionMaskInput {
  readonly id: string;
  readonly geometry: GeographicGeometry;
}

export interface RegionMaskOptions {
  readonly width?: number;
  readonly height?: number;
}

/** Owns CPU labels privately; consumers receive IDs or detached upload data only. */
export class OrreryRegionMask {
  readonly regionIds: readonly string[];
  readonly width: number;
  readonly height: number;
  readonly mapId: string;
  readonly #labels: Uint16Array;
  readonly #boundaries: Uint8Array;
  readonly #slots: ReadonlyMap<string, number>;

  constructor(mapId: string, width: number, height: number, regionIds: readonly string[],
    labels: Uint16Array, boundaries: Uint8Array) {
    if (!mapId || !Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
        width < 1 || width > MAX_PLANET_REGION_MASK_DIMENSION ||
        height < 1 || height > MAX_PLANET_REGION_MASK_DIMENSION ||
        labels.length !== width * height || boundaries.length !== labels.length ||
        regionIds.length > MAX_PLANET_REGION_MASK_SLOT ||
        new Set(regionIds).size !== regionIds.length) {
      throw new TypeError('Invalid region mask snapshot');
    }
    this.mapId = mapId;
    this.width = width;
    this.height = height;
    this.regionIds = Object.freeze([...regionIds]);
    this.#labels = labels.slice();
    this.#boundaries = boundaries.slice();
    this.#slots = new Map(this.regionIds.map((id, index) => [id, index + 1]));
    Object.freeze(this);
  }

  getSlot(regionId: string): number | undefined {
    return this.#slots.get(regionId);
  }

  resolveRegionAtUv(u: number, v: number): string | null {
    const index = getRegionMaskPixelIndex(u, v, this.width, this.height);
    if (index === null) return null;
    const slot = this.#labels[index] ?? 0;
    return slot === 0 ? null : this.regionIds[slot - 1] ?? null;
  }

  isBoundaryAtUv(u: number, v: number): boolean {
    const index = getRegionMaskPixelIndex(u, v, this.width, this.height);
    return index === null ? false : (this.#boundaries[index] ?? 0) !== 0;
  }

  resolveRegionAtPosition(position: GeographicPosition): string | null {
    if (!Number.isFinite(position[0]) || !Number.isFinite(position[1]) ||
        position[0] < -180 || position[0] > 180 ||
        position[1] < -90 || position[1] > 90) return null;
    const uv = geographicPositionToSphereUv(position[0], position[1]);
    return this.resolveRegionAtUv(uv.u, uv.v);
  }

  createTextureData(): PlanetRegionMaskTextureData {
    const data = new Uint8Array(this.#labels.length * 4);
    for (let index = 0; index < this.#labels.length; index += 1) {
      const offset = index * 4;
      const slot = this.#labels[index] ?? 0;
      data[offset] = slot & 0xff;
      data[offset + 1] = slot >>> 8;
      data[offset + 2] = this.#boundaries[index] ? 0xff : 0;
      data[offset + 3] = 0xff;
    }
    return { width: this.width, height: this.height, data };
  }
}
