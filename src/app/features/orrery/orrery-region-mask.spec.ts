import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GeographicGeometry, GeographicPosition, GeographicRing }
  from '@app/core/models/colonization-geometry.model';
import { buildOrreryRegionMask } from './orrery-region-mask-builder';
import { OrreryRegionMask } from './orrery-region-mask.model';
import { geographicPositionToSphereUv, sphereUvToRegionMaskUv, wrapUnit } from './orrery-region-mask-uv';

describe('orrery region mask', () => {
  it('aligns geographic anchors with Three.js SphereGeometry longitude and latitude UVs', () => {
    const geometry = new THREE.SphereGeometry(1, 4, 2);
    const uv = geometry.getAttribute('uv');
    const position = geometry.getAttribute('position');
    const coordinates = [0, 1, 2, 3].map((index) => {
      const vertex = index + 5;
      const longitude = THREE.MathUtils.radToDeg(Math.atan2(position.getX(vertex),
        position.getZ(vertex)));
      const latitude = THREE.MathUtils.radToDeg(Math.asin(position.getY(vertex)));
      return { uv: geographicPositionToSphereUv(longitude, latitude),
        sphereUv: { u: uv.getX(vertex), v: uv.getY(vertex) } };
    });
    for (const item of coordinates) {
      const difference = Math.abs(item.uv.u - item.sphereUv.u);
      expect(Math.min(difference, 1 - difference)).toBeLessThan(1e-12);
      expect(item.uv.v).toBeCloseTo(item.sphereUv.v, 12);
    }
    expect(sphereUvToRegionMaskUv(0.25, 0.5)).toEqual({ u: 0.5, v: 0.5 });
    geometry.dispose();
  });

  it('resolves deterministic labels independent of input order and wraps the dateline', () => {
    const regions = [
      { id: 'west', geometry: polygon([[-180, -30], [-120, -30], [-120, 30], [-180, 30]]) },
      { id: 'east', geometry: polygon([[120, -30], [180, -30], [180, 30], [120, 30]]) },
    ];
    const first = buildOrreryRegionMask('sample-map', regions, { width: 12, height: 6 });
    const second = buildOrreryRegionMask('sample-map', [...regions].reverse(),
      { width: 12, height: 6 });
    expect(first.regionIds).toEqual(['east', 'west']);
    expect(first.resolveRegionAtPosition([179, 0])).toBe('east');
    expect(first.resolveRegionAtPosition([-179, 0])).toBe('west');
    expect(first.resolveRegionAtPosition([0, 0])).toBeNull();
    expect(first.createTextureData().data).toEqual(second.createTextureData().data);
    expect(first.isBoundaryAtUv(0.75, 0.5)).toBe(true);
  });

  it('preserves holes, multipolygons and unassigned label zero', () => {
    const donut = polygon([[-90, -60], [90, -60], [90, 60], [-90, 60]],
      [[-30, -30], [-30, 30], [30, 30], [30, -30]]);
    const islands = { type: 'MultiPolygon' as const, coordinates: [
      polygonCoordinates([[120, -30], [150, -30], [150, 30], [120, 30]]),
      polygonCoordinates([[-150, -30], [-120, -30], [-120, 30], [-150, 30]]),
    ] };
    const mask = buildOrreryRegionMask('synthetic', [
      { id: 'donut', geometry: donut }, { id: 'islands', geometry: islands },
    ], { width: 12, height: 6 });
    expect(mask.resolveRegionAtPosition([0, 0])).toBeNull();
    expect(mask.resolveRegionAtPosition([60, 0])).toBe('donut');
    expect(mask.resolveRegionAtPosition([135, 0])).toBe('islands');
    expect(mask.resolveRegionAtPosition([-135, 0])).toBe('islands');
  });

  it('uses a stable half-open shared-edge rule and rejects rasterized interior overlap', () => {
    const left = { id: 'z-left', geometry: polygon([[-90, -45], [-45, -45],
      [-45, 45], [-90, 45]]) };
    const right = { id: 'a-right', geometry: polygon([[-45, -45], [0, -45],
      [0, 45], [-45, 45]]) };
    const mask = buildOrreryRegionMask('shared-edge', [left, right], { width: 8, height: 4 });
    expect(mask.resolveRegionAtPosition([-45, 0])).toBe('a-right');
    expect(() => buildOrreryRegionMask('overlap', [
      { id: 'a', geometry: polygon([[-1, -1], [1, -1], [1, 1], [-1, 1]]) },
      { id: 'b', geometry: polygon([[0, -1], [2, -1], [2, 1], [0, 1]]) },
    ], { width: 8, height: 4 })).toThrow('overlapping interiors');
  });

  it('packs labels and boundary coverage losslessly without exposing CPU storage', () => {
    const mask = buildOrreryRegionMask('pixels', [
      { id: 'region-a', geometry: polygon([[-90, -45], [0, -45], [0, 45], [-90, 45]]) },
    ], { width: 4, height: 2 });
    const first = mask.createTextureData();
    const second = mask.createTextureData();
    for (let y = 0; y < first.height; y += 1) {
      for (let x = 0; x < first.width; x += 1) {
        const offset = (y * first.width + x) * 4;
        const red = Math.floor((first.data[offset] ?? 0) / 255 * 255 + 0.5);
        const green = Math.floor((first.data[offset + 1] ?? 0) / 255 * 255 + 0.5);
        const decodedSlot = red + green * 256;
        const sphereU = wrapUnit((x + 0.5) / first.width - 0.25);
        const regionId = mask.resolveRegionAtUv(sphereU, (y + 0.5) / first.height);
        expect(decodedSlot).toBe(regionId ? mask.getSlot(regionId) : 0);
      }
    }
    const centerPixel = 0 * first.width + 1;
    const offset = centerPixel * 4;
    const slot = first.data[offset] + first.data[offset + 1] * 256;
    expect(slot).toBe(mask.getSlot('region-a'));
    expect(mask.isBoundaryAtUv(0.125, 0.25)).toBe(true);
    first.data.fill(0);
    expect(mask.resolveRegionAtPosition([-45, -45])).toBe('region-a');
    expect(second.data.some(value => value !== 0)).toBe(true);
  });

  it('decodes the high byte of a 16-bit slot at the matching sphere UV', () => {
    const regionIds = Array.from({ length: 257 }, (_, index) => `region-${index}`);
    const mask = new OrreryRegionMask('high-byte', 1, 1, regionIds,
      new Uint16Array([257]), new Uint8Array(1));
    const data = mask.createTextureData();
    const red = Math.floor((data.data[0] ?? 0) / 255 * 255 + 0.5);
    const green = Math.floor((data.data[1] ?? 0) / 255 * 255 + 0.5);
    const sphereU = wrapUnit(0.5 - 0.25);
    expect(red + green * 256).toBe(mask.getSlot('region-256'));
    expect(mask.resolveRegionAtUv(sphereU, 0.5)).toBe('region-256');
  });

  it('does not draw a boundary through one region split only at the longitude seam', () => {
    const acrossSeam = { type: 'MultiPolygon' as const, coordinates: [
      polygonCoordinates([[-180, -30], [0, -30], [0, 30], [-180, 30]]),
      polygonCoordinates([[0, -30], [180, -30], [180, 30], [0, 30]]),
    ] };
    const mask = buildOrreryRegionMask('seam', [{ id: 'one-region', geometry: acrossSeam }],
      { width: 12, height: 10 });
    expect(mask.resolveRegionAtUv(0.75, 0.5)).toBe('one-region');
    expect(mask.resolveRegionAtUv(0.7083333333333333, 0.5)).toBe('one-region');
    expect(mask.isBoundaryAtUv(0.75, 0.5)).toBe(false);
  });

  it('does not invent a boundary at the pole of a polar cap', () => {
    const polarCap = { type: 'MultiPolygon' as const, coordinates: [
      polygonCoordinates([[-180, 60], [0, 60], [0, 90], [-180, 90]]),
      polygonCoordinates([[0, 60], [180, 60], [180, 90], [0, 90]]),
    ] };
    const mask = buildOrreryRegionMask('polar', [{ id: 'north-cap', geometry: polarCap }],
      { width: 12, height: 10 });
    expect(mask.isBoundaryAtUv(0.75, 1)).toBe(false);
    expect(mask.isBoundaryAtUv(0.75, 0.85)).toBe(true);
  });

  it('rejects invalid dimensions and malformed geographic coordinates', () => {
    expect(() => buildOrreryRegionMask('bad', [], { width: 0, height: 1 })).toThrow();
    expect(() => buildOrreryRegionMask('too-wide', [], { width: 2049, height: 1 })).toThrow();
    expect(() => buildOrreryRegionMask('bad', [
      { id: 'bad', geometry: polygon([[-200, 0], [-150, 0], [-150, 20], [-200, 20]]) },
    ], { width: 2, height: 2 })).toThrow();
  });
});

function polygon(exterior: readonly (readonly [number, number])[],
  ...holes: readonly (readonly (readonly [number, number])[])[]): GeographicGeometry {
  return { type: 'Polygon', coordinates: [toRing(exterior), ...holes.map(toRing)] };
}

function polygonCoordinates(exterior: readonly (readonly [number, number])[]): readonly GeographicRing[] {
  return [toRing(exterior)];
}

function toRing(points: readonly (readonly [number, number])[]): GeographicRing {
  const coordinates = points.map(([longitude, latitude]) =>
    [longitude, latitude] as GeographicPosition);
  const first = coordinates[0];
  if (!first) throw new Error('Polygon requires points');
  return [...coordinates, first];
}
