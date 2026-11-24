import { describe, expect, it } from 'vitest';
import type { RegionReachGraph } from '../../models/colonization-reach.model';
import { getAllReachRegions, getBoundedRegionHops,
  validateRegionReachGraph } from './colonization-reach-graph';
import { reachGraph } from './colonization-reach-test-fixtures';

describe('prepared authored region graph', () => {
  it('reports disconnected components without inventing edges', () => {
    expect(validateRegionReachGraph(reachGraph)).toEqual({ disconnected: true,
      components: [['a', 'b', 'c', 'd'], ['island']] });
    expect(validateRegionReachGraph({ planetId: 'venus', regions: [] }))
      .toEqual({ disconnected: false, components: [] });
    expect(reachGraph.regions[4].neighborRegionIds).toEqual([]);
  });

  it('keeps all regions inspectable and protects copied identities', () => {
    const regions = getAllReachRegions(reachGraph);
    expect(regions.map((region) => region.id)).toEqual(['a', 'b', 'c', 'd', 'island']);
    expect(Object.isFrozen(regions)).toBe(true);
    expect(Object.isFrozen(regions[0].neighborRegionIds)).toBe(true);
    expect(regions).not.toBe(reachGraph.regions);
  });

  it.each([0, 1, 2, 3])('bounds BFS at %i hops, including its source', (bound) => {
    expect(getBoundedRegionHops(reachGraph, ['a'], bound)).toEqual(
      ['a', 'b', 'c', 'd'].slice(0, bound + 1).map((regionId, hops) => ({ regionId, hops })));
  });

  it('traverses cycles once, finds shortest hops and ignores author ordering', () => {
    const cycle: RegionReachGraph = { planetId: 'venus', regions: [
      { id: 'a', planetId: 'venus', neighborRegionIds: ['b', 'd'] },
      { id: 'b', planetId: 'venus', neighborRegionIds: ['a', 'c'] },
      { id: 'c', planetId: 'venus', neighborRegionIds: ['b', 'd'] },
      { id: 'd', planetId: 'venus', neighborRegionIds: ['a', 'c'] },
    ] };
    const expected = [{ regionId: 'a', hops: 0 }, { regionId: 'b', hops: 1 },
      { regionId: 'c', hops: 2 }, { regionId: 'd', hops: 1 }];
    expect(getBoundedRegionHops(cycle, ['a', 'a'], 200)).toEqual(expected);
    const reversed = { ...cycle, regions: [...cycle.regions].reverse()
      .map((region) => ({ ...region, neighborRegionIds: [...region.neighborRegionIds].reverse() })) };
    expect(getBoundedRegionHops(reversed, ['a'], 2)).toEqual(expected);
    expect(getBoundedRegionHops(cycle, ['d', 'a'], 1)).toEqual([
      { regionId: 'a', hops: 0 }, { regionId: 'b', hops: 1 },
      { regionId: 'c', hops: 1 }, { regionId: 'd', hops: 0 },
    ]);
  });

  it.each([
    ['unknown', ['missing']], ['self', ['a']], ['repeated', ['b', 'b']], ['asymmetric', ['c']],
  ])('throws for %s authored edges', (_label, neighborRegionIds) => {
    const malformed: RegionReachGraph = { ...reachGraph, regions: reachGraph.regions
      .map((region) => region.id === 'a' ? { ...region,
        neighborRegionIds: neighborRegionIds as readonly string[] } : region) };
    expect(() => validateRegionReachGraph(malformed)).toThrow('Invalid authored reach edge');
  });

  it('rejects duplicate IDs and mismatched region planets', () => {
    for (const id of ['', ' ', '\t\n']) {
      expect(() => validateRegionReachGraph({ ...reachGraph,
        regions: [{ id, planetId: 'venus', neighborRegionIds: [] }] })).toThrow('Invalid');
    }
    expect(() => validateRegionReachGraph({ ...reachGraph,
      regions: [...reachGraph.regions, reachGraph.regions[0]] })).toThrow('duplicate');
    expect(() => validateRegionReachGraph({ ...reachGraph,
      regions: [{ ...reachGraph.regions[0], planetId: 'mars' }] })).toThrow('Invalid');
  });

  it('rejects unknown BFS sources and invalid bounds, not unknown founding targets', () => {
    expect(() => getBoundedRegionHops(reachGraph, ['missing'], 2)).toThrow('Unknown reach anchor');
    for (const bound of [-1, 0.5, Infinity, NaN]) {
      expect(() => getBoundedRegionHops(reachGraph, ['a'], bound)).toThrow('hop bound');
    }
    expect(getBoundedRegionHops(reachGraph, [], 2)).toEqual([]);
  });
});