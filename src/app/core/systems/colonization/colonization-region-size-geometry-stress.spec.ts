import { describe, expect, it } from 'vitest';
import type { GeographicGeometry } from '../../models/colonization-geometry.model';
import { polygonGeometry, rectangleGeometry, rectangleRing, reverseGeometry,
  sphericalBandArea } from '../../models/colonization-region-size.spec-fixtures';
import { integrationSizeTuning, makeRegionSizeSnapshot } from '../../testing/colonization-region-size-test-fixtures';
import { deriveRegionSizeGroup } from './colonization-region-normalization';
import { getSphericalRegionArea } from './colonization-spherical-area';

interface AnalyticalGeometryCase {
  readonly name: string;
  readonly geometry: GeographicGeometry;
  readonly expected: number;
}

const hole = polygonGeometry(rectangleRing(10, 20, 40, 50), rectangleRing(15, 25, 25, 35));
const islands: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
  [rectangleRing(-20, -10, -10, 0)], [rectangleRing(20, 40, 30, 50)],
] };
const seam: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
  [rectangleRing(170, -10, 180, 10)], [rectangleRing(-180, -10, -170, 10)],
] };
const cases: readonly AnalyticalGeometryCase[] = [
  // ∫_0^L sin(H λ/L) dλ = L/H * (1 - cos(H)); L/H = 1 here.
  { name: 'oblique mapped triangle', geometry: polygonGeometry([[0, 0], [60, 0], [60, 60], [0, 0]]),
    expected: 1 - Math.cos(Math.PI / 3) },
  { name: 'subdivided oblique triangle',
    geometry: polygonGeometry([[0, 0], [30, 0], [60, 0], [60, 60], [30, 30], [0, 0]]),
    expected: 1 - Math.cos(Math.PI / 3) },
  { name: 'hole', geometry: hole,
    expected: sphericalBandArea(10, 20, 40, 50) - sphericalBandArea(15, 25, 25, 35) },
  { name: 'independently reversed hole', geometry: polygonGeometry(rectangleRing(10, 20, 40, 50),
    [...rectangleRing(15, 25, 25, 35)].reverse()),
    expected: sphericalBandArea(10, 20, 40, 50) - sphericalBandArea(15, 25, 25, 35) },
  { name: 'islands', geometry: islands,
    expected: sphericalBandArea(-20, -10, -10, 0) + sphericalBandArea(20, 40, 30, 50) },
  { name: 'reordered islands', geometry: { type: 'MultiPolygon', coordinates: [...islands.coordinates].reverse() },
    expected: sphericalBandArea(-20, -10, -10, 0) + sphericalBandArea(20, 40, 30, 50) },
  { name: 'explicit dateline split', geometry: seam, expected: sphericalBandArea(-10, -10, 10, 10) },
  { name: 'north pole band', geometry: rectangleGeometry(-180, 80, 0, 90),
    expected: sphericalBandArea(-180, 80, 0, 90) },
  { name: 'south pole band', geometry: rectangleGeometry(0, -90, 180, -80),
    expected: sphericalBandArea(0, -90, 180, -80) },
  { name: 'small positive high-latitude band', geometry: rectangleGeometry(120, 89.99, 120.001, 89.991),
    expected: sphericalBandArea(120, 89.99, 120.001, 89.991) },
];

describe('E1 mapped geometry into complete derived groups', () => {
  it.each(cases)('preserves analytical $name through kernel, winding and normalization', ({ geometry, expected }) => {
    const snapshot = makeRegionSizeSnapshot();
    const referenceGeometry = [rectangleGeometry(0, 0, 4, 2), rectangleGeometry(0, 0, 9, 2)];
    const expectedAreas = [expected, sphericalBandArea(0, 0, 4, 2), sphericalBandArea(0, 0, 9, 2)];
    const sorted = [...expectedAreas].sort((a, b) => a - b);
    const median = sorted[1];
    const lower = sorted[0] + (sorted[1] - sorted[0]) * 2 / 3;
    const upper = sorted[1] + (sorted[2] - sorted[1]) / 3;
    for (const candidate of [geometry, reverseGeometry(geometry)]) {
      const members = [candidate, ...referenceGeometry].map((shape, index) => {
        const result = getSphericalRegionArea(shape);
        if (result.status !== 'ready') throw new Error(result.reason);
        expect(Math.abs(result.steradians - expectedAreas[index]))
          .toBeLessThanOrEqual(expectedAreas[index] * 1e-10);
        return { ...snapshot.roster.memberships[index], steradians: result.steradians };
      });
      const group = deriveRegionSizeGroup(snapshot.roster.groups[0], members, integrationSizeTuning);
      if (group.status !== 'ready') throw new Error(group.reason);
      expect(Math.abs(group.medianSteradians - median)).toBeLessThanOrEqual(median * 1e-10);
      expect(Math.abs(group.lowerCutSteradians - lower)).toBeLessThanOrEqual(lower * 1e-10);
      expect(Math.abs(group.upperCutSteradians - upper)).toBeLessThanOrEqual(upper * 1e-10);
      group.regions.forEach((read, index) => {
        const area = expectedAreas[index];
        expect(read.category).toBe(area < lower ? 'small' : area > upper ? 'large' : 'medium');
        expect(read.multiplier).toBeCloseTo(Math.min(integrationSizeTuning.maximumMultiplier,
          Math.max(integrationSizeTuning.minimumMultiplier, Math.sqrt(area / median))), 12);
      });
    }
  });

  it('rejects an unsplit seam and touching hole instead of relaxing canonical topology', () => {
    const invalid = [rectangleGeometry(170, -10, -170, 10),
      polygonGeometry(rectangleRing(0, 0, 10, 10), rectangleRing(0, 2, 4, 4))];
    invalid.forEach(geometry => expect(getSphericalRegionArea(geometry))
      .toEqual({ status: 'rejected', reason: 'invalid-geometry' }));
  });
});