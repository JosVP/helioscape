import { describe, expect, it } from 'vitest';
import { CONCAVE_SAMPLE_RING, geographyFixture, geographyReferences,
  rectangleGeometry, rectangleRing, singleRegionSample } from './colonization-geography-test-fixtures';
import type { GeographicGeometry } from './colonization-geometry.model';
import { validateSampleGeographyMap } from './colonization-geography.validation';

describe('explicit sample coverage partitions', () => {
  const validate = (value: unknown): void => { validateSampleGeographyMap(value, geographyReferences()); };

  it('accepts full synthetic three-cell partial-domain partition, not a 50-region minimum', () => {
    expect(() => validate(geographyFixture())).not.toThrow();
    expect(() => validate(singleRegionSample(rectangleGeometry(0, 0, 2, 2), [1, 1]))).not.toThrow();
  });

  it('accepts identical region/domain decimal triangle without phantom longitude slab', () => {
    const triangle: GeographicGeometry = { type: 'Polygon',
      coordinates: [[[-0.3, 1.5], [0.7, 1.5], [-0.3, 3.3], [-0.3, 1.5]]] };
    expect(() => validate(singleRegionSample(triangle, [0, 2]))).not.toThrow();
  });

  it('accepts decimal rectangle bounds split along an opposing shared diagonal', () => {
    const sample = geographyFixture();
    const { recommendations: _recommendations, ...base } = sample;
    const a: GeographicGeometry = { type: 'Polygon',
      coordinates: [[[0.2, -0.8], [1, -0.8], [0.2, 0], [0.2, -0.8]]] };
    const b: GeographicGeometry = { type: 'Polygon',
      coordinates: [[[1, -0.8], [1, 0], [0.2, 0], [1, -0.8]]] };
    expect(() => validate({ ...base,
      coverage: { type: 'bounds', bounds: { west: 0.2, east: 1, south: -0.8, north: 0 } },
      regions: [{ ...sample.regions[0], neighborRegionIds: [sample.regions[1].id] },
        { ...sample.regions[1], neighborRegionIds: [sample.regions[0].id] }],
      boundaries: [{ ...sample.boundaries[0], geometry: a, interiorAnchor: [0.4, -0.6] },
        { ...sample.boundaries[1], geometry: b, interiorAnchor: [0.8, -0.2] }],
    })).not.toThrow();
  });

  it('accepts a concave region with explicitly non-foundable unassigned notch', () => {
    const map = singleRegionSample({ type: 'Polygon', coordinates: [CONCAVE_SAMPLE_RING] },
      [1, 4], rectangleGeometry(0, 0, 6, 6));
    expect(() => validate({ ...map, unassigned: [{ id: 'sample-notch', foundable: false,
      reason: geographyFixture().description, geometry: rectangleGeometry(2, 2, 4, 6) }] })).not.toThrow();
    expect(() => validate(map)).toThrow('gap');
  });

  it('requires explicit unassigned geometry to fill a region hole', () => {
    const geometry: GeographicGeometry = { type: 'Polygon',
      coordinates: [rectangleRing(0, 0, 6, 6), rectangleRing(2, 2, 4, 4)] };
    const map = singleRegionSample(geometry, [1, 1], rectangleGeometry(0, 0, 6, 6));
    const unassigned = { id: 'sample-hole', foundable: false, reason: map.description,
      geometry: rectangleGeometry(2, 2, 4, 4) };
    expect(() => validate(map)).toThrow('gap');
    expect(() => validate({ ...map, unassigned: [unassigned] })).not.toThrow();
    expect(() => validate({ ...map, unassigned: [{ ...unassigned, foundable: true }] })).toThrow('non-foundable');
    expect(() => validate({ ...map, unassigned: [{ ...unassigned, reason: ' ' }] })).toThrow('reason');
  });

  it('partitions islands and holes without counting removed interiors as overlap', () => {
    const geometry: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
      [rectangleRing(0, 0, 8, 8), rectangleRing(2, 2, 6, 6)], [rectangleRing(3, 3, 5, 5)],
    ] };
    const map = singleRegionSample(geometry, [4, 4], rectangleGeometry(0, 0, 8, 8));
    expect(() => validate({ ...map, unassigned: [{ id: 'sample-surrounding-hole', foundable: false,
      reason: map.description, geometry: { type: 'Polygon',
        coordinates: [rectangleRing(2, 2, 6, 6), rectangleRing(3, 3, 5, 5)] } }] })).not.toThrow();
  });

  it('rejects gaps and outside-domain regions, not just equal total-area coverage', () => {
    const map = singleRegionSample(rectangleGeometry(0, 0, 2, 2), [1, 1], rectangleGeometry(0, 0, 3, 2));
    expect(() => validate(map)).toThrow('gap');
    const shifted = singleRegionSample(rectangleGeometry(1, 0, 3, 2), [2, 1], rectangleGeometry(0, 0, 2, 2));
    expect(() => validate(shifted)).toThrow();
    expect(() => validate(singleRegionSample(rectangleGeometry(-1, -1, 3, 3),
      [1, 1], rectangleGeometry(0, 0, 2, 2)))).toThrow('outside coverage');
  });

  it('does not erase narrow representable gaps/overlaps with boundary tolerance', () => {
    const sample = geographyFixture();
    const gap = structuredClone(sample);
    const offset = 5e-10;
    for (const index of [0, 3, 4]) gap.boundaries[1].geometry.coordinates[0][index][0] += offset;
    expect(() => validate(gap)).toThrow('gap');
    const overlap = structuredClone(sample);
    for (const index of [0, 3, 4]) overlap.boundaries[1].geometry.coordinates[0][index][0] -= offset;
    expect(() => validate(overlap)).toThrow('overlap');
  });

  it('rejects overlaps and exactly coincident boundary fixtures', () => {
    const overlapping = geographyFixture();
    overlapping.boundaries[1].geometry.coordinates[0][0] = [1, 0];
    overlapping.boundaries[1].geometry.coordinates[0][3] = [1, 2];
    overlapping.boundaries[1].geometry.coordinates[0][4] = [1, 0];
    expect(() => validate(overlapping)).toThrow('overlap');
    const coincident = geographyFixture();
    coincident.boundaries[1].geometry = structuredClone(coincident.boundaries[0].geometry);
    coincident.boundaries[1].interiorAnchor = [1, 1];
    expect(() => validate(coincident)).toThrow('overlap');
  });

  it('detects unexpected concave crossbars and unassigned overlap', () => {
    const map = singleRegionSample({ type: 'Polygon', coordinates: [CONCAVE_SAMPLE_RING] },
      [1, 4], rectangleGeometry(-1, 0, 7, 6));
    expect(() => validate({ ...map, unassigned: [{ id: 'sample-crossbar', foundable: false,
      reason: map.description, geometry: rectangleGeometry(-1, 4, 7, 5) }] })).toThrow();
    const simple = singleRegionSample(rectangleGeometry(0, 0, 2, 2), [1, 1]);
    expect(() => validate({ ...simple, unassigned: [{ id: 'sample-overlap', foundable: false,
      reason: simple.description, geometry: rectangleGeometry(1, 0, 2, 2) }] })).toThrow('overlap');
  });

  it('validates nonrectangular domains, including holes and split dateline/pole pieces', () => {
    const concave: GeographicGeometry = { type: 'Polygon', coordinates: [CONCAVE_SAMPLE_RING] };
    expect(() => validate(singleRegionSample(concave, [1, 4]))).not.toThrow();
    expect(() => validate(singleRegionSample(rectangleGeometry(0, 0, 6, 6), [1, 1], concave))).toThrow('outside');
    const split: GeographicGeometry = { type: 'MultiPolygon', coordinates: [
      [rectangleRing(170, 80, 180, 90)], [rectangleRing(-180, 80, -170, 90)],
    ] };
    expect(() => validate(singleRegionSample(split, [-175, 85]))).not.toThrow();
    const holeDomain: GeographicGeometry = { type: 'Polygon',
      coordinates: [rectangleRing(0, 0, 6, 6), rectangleRing(2, 2, 4, 4)] };
    expect(() => validate(singleRegionSample(holeDomain, [1, 1]))).not.toThrow();
  });

  it.each([
    { type: 'bounds', bounds: { west: -170, east: 170, south: 0, north: 2 } },
    { type: 'bounds', bounds: { west: 2, east: 0, south: 0, north: 2 } },
    { type: 'bounds', bounds: { west: 0, east: 2, south: 2, north: 2 } },
    { type: 'bounds', bounds: { west: 0, east: Infinity, south: 0, north: 2 } },
    null, undefined,
  ])('rejects ambiguous/missing domain %j', coverage => {
    expect(() => validate({ ...geographyFixture(), coverage })).toThrow();
  });
});