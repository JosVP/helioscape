import { validateGeographicGeometry } from '@app/core/models/colonization-geometry.validation';
import { geometryPieces, visitGeographyCells } from '@app/core/models/colonization-geometry-sweep';
import { MAX_PLANET_REGION_MASK_DIMENSION, MAX_PLANET_REGION_MASK_SLOT }
  from '@app/shared/rendering/planet-region-mask-texture';
import type { GeographicGeometry, GeographicPolygonCoordinates, GeographicRing }
  from '@app/core/models/colonization-geometry.model';
import { DEFAULT_REGION_MASK_HEIGHT, DEFAULT_REGION_MASK_WIDTH, OrreryRegionMask }
  from './orrery-region-mask.model';
import type { RegionMaskInput, RegionMaskOptions } from './orrery-region-mask.model';

interface LongitudeSpan {
  readonly start: number;
  readonly end: number;
}

export function buildOrreryRegionMask(mapId: string, input: readonly RegionMaskInput[],
  options: RegionMaskOptions = {}): OrreryRegionMask {
  const width = options.width ?? DEFAULT_REGION_MASK_WIDTH;
  const height = options.height ?? DEFAULT_REGION_MASK_HEIGHT;
  validateBuildInput(mapId, input, width, height);
  const regions = [...input].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  validateRegionDisjointness(regions);
  const labels = new Uint16Array(width * height);
  regions.forEach((region, index) => {
    const slot = index + 1;
    for (const piece of getPieces(region.geometry)) {
      rasterizePiece(piece, slot, labels, width, height);
    }
  });
  return new OrreryRegionMask(mapId, width, height, regions.map(region => region.id),
    labels, deriveBoundaries(labels, width, height));
}

function validateRegionDisjointness(regions: readonly RegionMaskInput[]): void {
  const owners: number[] = [];
  const pieces = regions.flatMap((region, index) => {
    const regionPieces = geometryPieces(region.geometry);
    owners.push(...regionPieces.map(() => index));
    return regionPieces;
  });
  visitGeographyCells(pieces, occupied => {
    const interiorOwners = new Set<number>();
    occupied.forEach((isInside, index) => {
      if (isInside) interiorOwners.add(owners[index] ?? -1);
    });
    if (interiorOwners.size > 1) throw new Error('Region geometries contain overlapping interiors');
  });
}

function validateBuildInput(mapId: string, regions: readonly RegionMaskInput[],
  width: number, height: number): void {
  if (!mapId || !Array.isArray(regions) || !Number.isSafeInteger(width) || width < 1 ||
      width > MAX_PLANET_REGION_MASK_DIMENSION || !Number.isSafeInteger(height) ||
      height < 1 || height > MAX_PLANET_REGION_MASK_DIMENSION) {
    throw new TypeError('Invalid region mask identity or dimensions');
  }
  if (regions.length > MAX_PLANET_REGION_MASK_SLOT) {
    throw new RangeError('Region mask exceeds 16-bit slots');
  }
  const ids = new Set<string>();
  for (const region of regions) {
    if (!region.id || ids.has(region.id)) throw new TypeError('Region mask IDs must be unique');
    ids.add(region.id);
    validateGeographicGeometry(region.geometry);
  }
}

function getPieces(geometry: GeographicGeometry): readonly GeographicPolygonCoordinates[] {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

function rasterizePiece(piece: GeographicPolygonCoordinates, slot: number,
  labels: Uint16Array, width: number, height: number): void {
  const [exterior, ...holes] = piece;
  if (!exterior) return;
  const [south, north] = ringLatitudeBounds(exterior);
  const firstRow = Math.max(0, Math.ceil((south + 90) * height / 180 - 0.5));
  const endRow = Math.min(height, Math.ceil((north + 90) * height / 180 - 0.5));
  for (let y = firstRow; y < endRow; y += 1) {
    const latitude = -90 + (y + 0.5) * 180 / height;
    const outer = getRingSpans(exterior, latitude);
    const excluded = holes.flatMap(hole => getRingSpans(hole, latitude))
      .sort((a, b) => a.start - b.start);
    for (const span of subtractSpans(outer, excluded)) {
      fillSpan(span, slot, labels, width, y);
    }
  }
}

function ringLatitudeBounds(ring: GeographicRing): readonly [number, number] {
  let south = Number.POSITIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;
  for (const point of ring) {
    south = Math.min(south, point[1]);
    north = Math.max(north, point[1]);
  }
  return [south, north];
}

function getRingSpans(ring: GeographicRing, latitude: number): LongitudeSpan[] {
  const crossings: number[] = [];
  for (let index = 1; index < ring.length; index += 1) {
    const start = ring[index - 1], end = ring[index];
    if (!start || !end || (start[1] > latitude) === (end[1] > latitude)) continue;
    crossings.push(start[0] + (latitude - start[1]) * (end[0] - start[0]) /
      (end[1] - start[1]));
  }
  crossings.sort((a, b) => a - b);
  if (crossings.length % 2 !== 0) throw new Error('Region mask scanline has an odd crossing count');
  const spans: LongitudeSpan[] = [];
  for (let index = 0; index < crossings.length; index += 2) {
    const start = crossings[index], end = crossings[index + 1];
    if (start !== undefined && end !== undefined && end > start) spans.push({ start, end });
  }
  return spans;
}

function subtractSpans(outer: readonly LongitudeSpan[],
  excluded: readonly LongitudeSpan[]): LongitudeSpan[] {
  const result: LongitudeSpan[] = [];
  for (const span of outer) {
    let cursor = span.start;
    for (const hole of excluded) {
      if (hole.end <= cursor || hole.start >= span.end) continue;
      if (hole.start > cursor) result.push({ start: cursor, end: Math.min(hole.start, span.end) });
      cursor = Math.max(cursor, hole.end);
      if (cursor >= span.end) break;
    }
    if (cursor < span.end) result.push({ start: cursor, end: span.end });
  }
  return result;
}

function fillSpan(span: LongitudeSpan, slot: number, labels: Uint16Array,
  width: number, y: number): void {
  const first = Math.max(0, Math.ceil((span.start + 180) * width / 360 - 0.5));
  const end = Math.min(width, Math.ceil((span.end + 180) * width / 360 - 0.5));
  for (let x = first; x < end; x += 1) {
    const index = y * width + x;
    const existing = labels[index] ?? 0;
    if (existing !== 0 && existing !== slot) {
      throw new Error('Region mask contains overlapping interior coverage');
    }
    labels[index] = slot;
  }
}

function deriveBoundaries(labels: Uint16Array, width: number, height: number): Uint8Array {
  const boundaries = new Uint8Array(labels.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const label = labels[index] ?? 0;
      if (label === 0) continue;
      const left = y * width + (x + width - 1) % width;
      const right = y * width + (x + 1) % width;
      const above = y > 0 ? index - width : index;
      const below = y + 1 < height ? index + width : index;
      if (labels[left] !== label || labels[right] !== label ||
          labels[above] !== label || labels[below] !== label) boundaries[index] = 1;
    }
  }
  return boundaries;
}
