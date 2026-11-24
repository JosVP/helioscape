import { describe, expect, it } from 'vitest';
import { geographyFixture, geographyReferences, rectangleGeometry,
  rectangleRing, singleRegionSample } from './colonization-geography-test-fixtures';
import { validateSampleGeographyMap } from './colonization-geography.validation';

describe('authored neighbor topology independent from geometry', () => {
  const validate = (value: unknown): ReturnType<typeof validateSampleGeographyMap> =>
    validateSampleGeographyMap(value, geographyReferences());

  it('accepts A-B-C surface/coast/underwater chain and partial shared segments', () => {
    const sample = geographyFixture();
    // Subdivide B's left edge while A retains one full edge.
    sample.boundaries[1].geometry.coordinates[0].splice(4, 0, [2, 1]);
    expect(validate(sample).graph).toEqual({ components: [['sample-a', 'sample-b', 'sample-c']], disconnected: false });
    expect(sample.regions[0].neighborRegionIds).toEqual(['sample-b']);
    const map = singleRegionSample(rectangleGeometry(0, 0, 2, 2), [1, 1], rectangleGeometry(0, 0, 3, 2));
    expect(() => validate({ ...map,
      regions: [{ ...map.regions[0], neighborRegionIds: ['sample-b'] },
        { ...map.regions[0], id: 'sample-b', category: 'deep_water', neighborRegionIds: ['sample-a'] }],
      boundaries: [...map.boundaries, { id: 'sample-boundary-b', regionId: 'sample-b',
        interiorAnchor: [2.5, 0.5], geometry: rectangleGeometry(2, 0, 3, 1) }],
      unassigned: [{ id: 'sample-rest', foundable: false, reason: map.description,
        geometry: rectangleGeometry(2, 1, 3, 2) }],
    })).not.toThrow();
  });

  it('reports missing adjacency without deriving/fixing the graph', () => {
    const sample = geographyFixture();
    sample.regions[0].neighborRegionIds = [];
    sample.regions[1].neighborRegionIds = ['sample-c'];
    const before = structuredClone(sample);
    expect(() => validate(sample)).toThrow('Missing authored adjacency');
    expect(sample).toEqual(before);
  });

  it('accepts a diagonal partition and subdivided shared sloping edges', () => {
    const map = singleRegionSample({ type: 'Polygon', coordinates: [
      [[0, 0], [4, 0], [0, 4], [0, 0]],
    ] }, [1, 1], rectangleGeometry(0, 0, 4, 4));
    expect(() => validate({ ...map,
      regions: [{ ...map.regions[0], neighborRegionIds: ['sample-b'] },
        { ...map.regions[0], id: 'sample-b', neighborRegionIds: ['sample-a'] }],
      boundaries: [...map.boundaries, { id: 'sample-boundary-b', regionId: 'sample-b', interiorAnchor: [3, 3],
        geometry: { type: 'Polygon', coordinates: [[[4, 0], [4, 4], [0, 4], [2, 2], [4, 0]]] } }],
    })).not.toThrow();
  });

  it('rejects authored non-neighbor borders with no positive shared length', () => {
    const sample = geographyFixture();
    sample.regions[0].neighborRegionIds.push('sample-c');
    sample.regions[2].neighborRegionIds.push('sample-a');
    expect(() => validate(sample)).toThrow('lack shared edge');
  });

  it('does not equate corner touching with a shared edge', () => {
    const geometry = { type: 'MultiPolygon' as const, coordinates: [
      [rectangleRing(0, 0, 2, 2)], [rectangleRing(2, 2, 4, 4)],
    ] };
    const map = singleRegionSample(rectangleGeometry(0, 0, 2, 2), [1, 1], geometry);
    const corner = { ...map,
      regions: [{ ...map.regions[0], neighborRegionIds: ['sample-b'] },
        { ...map.regions[0], id: 'sample-b', neighborRegionIds: ['sample-a'] }],
      boundaries: [...map.boundaries, { id: 'sample-boundary-b', regionId: 'sample-b',
        geometry: rectangleGeometry(2, 2, 4, 4), interiorAnchor: [3, 3] }],
    };
    expect(() => validate(corner)).toThrow('lack shared edge');
    const disconnected = { ...corner, regions: corner.regions.map(region => ({ ...region, neighborRegionIds: [] })) };
    expect(validate(disconnected).graph).toEqual({ components: [['sample-a'], ['sample-b']], disconnected: true });
  });

  it('allows authored adjacency around a hole filled by another region', () => {
    const map = singleRegionSample({ type: 'Polygon',
      coordinates: [rectangleRing(0, 0, 6, 6), rectangleRing(2, 2, 4, 4)] },
    [1, 1], rectangleGeometry(0, 0, 6, 6));
    expect(() => validate({ ...map,
      regions: [{ ...map.regions[0], neighborRegionIds: ['sample-b'] },
        { ...map.regions[0], id: 'sample-b', neighborRegionIds: ['sample-a'] }],
      boundaries: [...map.boundaries, { id: 'sample-boundary-b', regionId: 'sample-b',
        geometry: rectangleGeometry(2, 2, 4, 4), interiorAnchor: [3, 3] }],
    })).not.toThrow();
  });

  it.each(['unknown', 'self', 'repeated', 'asymmetric', 'wrong-planet'])('rejects %s authored graph', kind => {
    const sample = geographyFixture();
    if (kind === 'unknown') sample.regions[0].neighborRegionIds.push('sample-missing');
    if (kind === 'self') sample.regions[0].neighborRegionIds.push('sample-a');
    if (kind === 'repeated') sample.regions[0].neighborRegionIds.push('sample-b');
    if (kind === 'asymmetric') sample.regions[1].neighborRegionIds = ['sample-c'];
    if (kind === 'wrong-planet') sample.regions[0].planetId = 'venus';
    expect(() => validate(sample)).toThrow();
  });

  it('does not invent dateline seam adjacency', () => {
    const coverage = { type: 'MultiPolygon' as const, coordinates: [
      [rectangleRing(170, 0, 180, 10)], [rectangleRing(-180, 0, -170, 10)],
    ] };
    const map = singleRegionSample(rectangleGeometry(170, 0, 180, 10), [175, 5], coverage);
    const seam = { ...map,
      regions: [{ ...map.regions[0], neighborRegionIds: ['sample-b'] },
        { ...map.regions[0], id: 'sample-b', neighborRegionIds: ['sample-a'] }],
      boundaries: [...map.boundaries, { id: 'sample-boundary-b', regionId: 'sample-b',
        geometry: rectangleGeometry(-180, 0, -170, 10), interiorAnchor: [-175, 5] }],
    };
    expect(() => validate(seam)).toThrow('lack shared edge');
  });
});