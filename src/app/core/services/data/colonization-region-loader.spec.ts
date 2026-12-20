import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '../data.service';
import { mockFetchFor } from '../data-service.spec-fetch';
import { marsColonization, venusColonization } from '../../testing/colonization-test-data';
import { loadColonizationPlanet } from './colonization-region-loader';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe.each(['mars', 'venus'] as const)('%s region manifest loader', planetId => {
  const manifestPath = `/data/colonization/${planetId}-regions.json`;
  const prefix = `/data/colonization/${planetId}-regions/`;
  const regionPath = `${prefix}${planetId === 'mars' ? 'northern-plains' : 'highlands'}.json`;

  it('preserves the complete authored definition and region ordering', async () => {
    mockFetchFor(new DataService());
    expect(await loadColonizationPlanet(planetId))
      .toEqual(planetId === 'mars' ? marsColonization : venusColonization);
  });

  it.each([null, [], {}, { files: [] }, { files: 'regions.json' }, { files: [null] },
    { files: [42] }, { files: [regionPath], extra: true }, { files: [regionPath, regionPath] },
    { files: [`${prefix}../regions.json`] }, { files: ['https://example.com/regions.json'] },
    { files: [`${prefix}nested/regions.json`] }, { files: [`${prefix}regions.json?x=1`] },
    { files: [`${prefix}regions.json#x`] }, { files: [`${prefix}%2e%2e.json`] },
    { files: [`${prefix}regions.JSON`] }, { files: [`${prefix}regions.json `] },
    { files: ['/data/colonization/shared.json'] },
    { files: [`/data/ai/colonization/${planetId === 'mars' ? 'venus' : 'mars'}-regions/highlands.json`] },
    { files: [`/data/ai/colonization/${planetId}-regions/../regions.json`] },
    { files: [`/data/colonization/${planetId === 'mars' ? 'venus' : 'mars'}-regions/highlands.json`] },
  ])('rejects malformed manifests without fetching their entries: %j', async manifest => {
    mockFetchFor(new DataService(), { [manifestPath]: manifest });
    await expect(loadColonizationPlanet(planetId))
      .rejects.toThrow(`invalid region manifest in "${manifestPath}"`);
    expect(vi.mocked(fetch).mock.calls.map(([path]) => path))
      .toEqual([`/data/colonization/${planetId}.json`, manifestPath]);
  });

  it.each([manifestPath, regionPath])('rejects missing required %s without fallback', async path => {
    mockFetchFor(new DataService(), { [path]: undefined });
    await expect(loadColonizationPlanet(planetId)).rejects.toThrow(`HTTP 404 fetching "${path}"`);
  });

  it.each([manifestPath, regionPath])('reports invalid JSON at %s', async path => {
    mockFetchFor(new DataService());
    const base = vi.mocked(fetch).getMockImplementation();
    if (!base) throw new Error('Missing fetch fixture');
    vi.mocked(fetch).mockImplementation((url, init) => url === path
      ? Promise.resolve(new Response('{', { status: 200 }))
      : base(url, init));
    await expect(loadColonizationPlanet(planetId)).rejects.toThrow(`malformed JSON in "${path}"`);
  });

  it.each([null, {}, [], [null], [{ planetId: 'earth' }]])(
    'rejects malformed or empty regional groups: %j', async group => {
      mockFetchFor(new DataService(), { [regionPath]: group });
      await expect(loadColonizationPlanet(planetId)).rejects.toThrow(`invalid region group in "${regionPath}"`);
    });

  it.each([{}, { planetId, regions: null }, { planetId, regions: [{ id: 'inline' }] },
    { planetId: 'earth', regions: [] }])('rejects missing or inline header regions: %j', async header => {
    const path = `/data/colonization/${planetId}.json`;
    mockFetchFor(new DataService(), { [path]: header });
    await expect(loadColonizationPlanet(planetId)).rejects.toThrow(`invalid split planet definition in "${path}"`);
  });
});