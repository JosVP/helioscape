import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from './data.service';
import { mockFetchFor, mockGeographyPaths } from './data-service.spec-fetch';
import economyJson from '../../../../public/data/colonization/economy.json';
import profilesJson from '../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import cloudSitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import marsJson from '../../../../public/data/colonization/mars.json';
import venusJson from '../../../../public/data/colonization/venus.json';
import { ColonizationDataCatalog } from './data/colonization-data.catalog';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';

describe('DataService loading', () => {
  let service: DataService;

  beforeEach(() => { service = new DataService(); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('creates the service', () => { expect(service).toBeTruthy(); });

  it('fetches all JSON files and logs success', async () => {
    mockFetchFor(service);
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const fetchMock = vi.mocked(fetch);
    await service.loadAll();
    expect(fetchMock).toHaveBeenCalledTimes(67);
    expect(fetchMock).not.toHaveBeenCalledWith('/data/tech-tree.json');
    for (const path of [
      '/data/planets.json', '/data/planets/jupiter.json', '/data/research-tracks.json',
      '/data/research-layout.json', '/data/research-arcs.json', '/data/mercury-buildings.json',
      '/data/mercury-components.json', '/data/mercury-destinations.json',
      '/data/mercury-upgrades.json', '/data/bio-phases.json', '/data/bio-organisms.json',
      '/data/mercury-map.json', '/data/mercury-onboarding.json', '/data/moon.json',
      '/data/terraforming.json', '/data/colonization/shared.json', '/data/orrery-infrastructure.json',
      '/data/culture-events/colonization-mars.json',
      '/data/culture-events/colonization-venus.json',
      '/data/colonization/mars-regions.json',
      '/data/colonization/venus-regions.json',
      '/data/colonization/venus-regions/highlands.json',
      '/data/colonization/venus-regions/ocean-basins.json',
      '/data/ai/colonization/mars-regions/provisional-sectors-1.json',
      '/data/ai/colonization/mars-regions/provisional-sectors-2.json',
      '/data/ai/colonization/mars-regions/provisional-sectors-3.json',
      '/data/colonization/contracts.json', '/data/colonization/economy.json',
      '/data/colonization/profiles.json', '/data/colonization/settlement-focuses.json',
      '/data/ai/colonization/cloud-sites.json', '/data/ai/colonization/terminator-project.json',
      '/data/ai/colonization/outposts/mars.json', '/data/ai/colonization/outposts/venus.json',
      '/data/ai/colonization/outposts/jupiter.json', '/data/ai/colonization/outposts/saturn.json',
      '/data/ai/colonization/outposts/uranus.json', '/data/ai/colonization/outposts/neptune.json',
      '/data/ai/colonization/outposts/europa.json', '/data/ai/colonization/outposts/enceladus.json',
      '/data/colonization/natural-growth.json',
      '/data/ai/colonization/poc-geography/mars.json',
      '/data/ai/colonization/poc-geography/venus.json',
      ...mockGeographyPaths,
    ]) expect(fetchMock).toHaveBeenCalledWith(path);
    expect(consoleSpy).toHaveBeenCalledWith('DataService: all game data loaded');
    consoleSpy.mockRestore();
  });

  it('throws and logs when a file returns a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => url === '/data/planets.json'
      ? Promise.resolve({ ok: false, status: 500 } as Response)
      : Promise.resolve({ ok: true, status: 200,
          json: () => Promise.resolve([]) } as Response)));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(service.loadAll()).rejects.toThrow(
      'DataService: HTTP 500 fetching "/data/planets.json"');
    expect(errorSpy).toHaveBeenCalledWith('DataService: failed to load game data',
      expect.any(Error));
    errorSpy.mockRestore();
  });

  it('loads all renamed projections and preserves extracted region content', async () => {
    mockFetchFor(service);
    await service.loadAll();
    for (const expected of [marsColonization, venusColonization]) {
      const planetId = expected.planetId as 'mars' | 'venus';
      const loaded = service.getColonizationPlanet(planetId);
      expect(loaded.regions).toEqual(expected.regions);
      expect(loaded.regions).toHaveLength(planetId === 'mars' ? 50 : 2);
      for (const region of loaded.regions) {
        expect(service.getColonizationRegion(planetId, region.id)).toEqual(region);
        expect(Object.isFrozen(region.projections)).toBe(true);
        for (const projection of region.projections) {
          expect(projection.habitabilityStars).toEqual(expect.any(Number));
          expect(projection).not.toHaveProperty('livabilityStars');
        }
      }
    }
    const aphrodite = service.getColonizationRegion('venus', 'venus_aphrodite_basin');
    expect(aphrodite).toBeDefined();
    if (!aphrodite) throw new Error('Missing loaded Aphrodite region');
    for (const projection of aphrodite.projections) {
      expect(projection.mineralsStars).toBe(projection.surfaceState === 'submerged' ? 0 : 3);
    }
  });

  it('exposes frozen preparation lookups without changing prototype tuning, grants or unlocks', async () => {
    mockFetchFor(service);
    await service.loadAll();
    expect(service.getColonizationEconomyTuning()).toEqual(economyJson.economy);
    expect(service.getColonizationPopulationTuning()).toEqual(economyJson.population);
    expect(service.getColonizationImportConversionTuning()).toEqual(economyJson.importConversions);
    expect(service.getDysonPanelFundingTuning()).toEqual(economyJson.dysonFunding);
    expect(service.getColonizationFoundingSupportTuning()).toEqual(economyJson.foundingSupport);
    expect(Object.isFrozen(service.getColonizationImportConversionTuning())).toBe(true);
    expect(Object.isFrozen(service.getDysonPanelFundingTuning().replenishmentTargets)).toBe(true);
    expect(Object.isFrozen(service.getColonizationFoundingSupportTuning().tierCostMultipliers)).toBe(true);
    for (const id of ['mars', 'venus_spun', 'venus_unspun'] as const) {
      const profile = service.getColonizationCivilizationProfile(id);
      expect(profile).toEqual(profilesJson[id]);
      expect(Object.isFrozen(profile.conditions)).toBe(true);
      expect(Object.isFrozen(profile.conditions[1])).toBe(true);
    }
    expect(service.getColonizationSettlementFocuses()).toEqual(focusesJson);
    expect(Object.isFrozen(service.getColonizationSettlementFocuses())).toBe(true);
    for (const id of ['agriculture', 'mining', 'city'] as const) {
      const focus = service.getColonizationSettlementFocus(id);
      expect(Object.isFrozen(focus)).toBe(true);
      expect(Object.isFrozen(focus.allowedOrdinaryEnvironments)).toBe(true);
    }
    expect(Object.isFrozen(service.getColonizationEconomyTuning().starModifiers)).toBe(true);
    expect(Object.isFrozen(service.getColonizationPopulationTuning().tierThresholds)).toBe(true);
    expect(service.getColonizationContractDefinitions()).not.toHaveProperty('defaultFocus');
    expect(service.getColonizationContractDefinitions().terminator?.purpose).toBe('poc');
    expect(service.getColonizationContractDefinitions().cloudSites).toEqual(cloudSitesJson);
    expect(Object.isFrozen(service.getColonizationContractDefinitions().cloudSites[0].position)).toBe(true);
    expect(service.getColonizationShared()).toEqual(sharedJson);
    expect(service.getColonizationShared().settlerPool).toEqual({
      startingGrant: 60000, settlersPerYear: 3000,
    });
    for (const definition of [marsJson, venusJson]) {
      const { regions: _regions, ...expected } = definition;
      const { regions: _loadedRegions, ...loaded } = service.getColonizationPlanet(definition.planetId as 'mars' | 'venus');
      expect(loaded).toEqual(expected);
    }
  });

  it.each(['/data/colonization/contracts.json', '/data/colonization/economy.json',
    '/data/colonization/profiles.json', '/data/colonization/settlement-focuses.json',
    '/data/ai/colonization/cloud-sites.json', '/data/ai/colonization/terminator-project.json',
    '/data/ai/colonization/outposts/jupiter.json', '/data/ai/colonization/outposts/saturn.json',
    '/data/ai/colonization/outposts/uranus.json', '/data/ai/colonization/outposts/neptune.json',
    '/data/colonization/mars-regions.json', '/data/colonization/venus-regions.json',
    '/data/colonization/venus-regions/highlands.json', '/data/colonization/venus-regions/ocean-basins.json',
    '/data/ai/colonization/poc-geography/mars.json', '/data/ai/colonization/poc-geography/venus.json',
    ...mockGeographyPaths])(
    'does not initialize catalogs or log success when required %s is missing', async path => {
      mockFetchFor(service, { [path]: undefined });
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const success = vi.spyOn(console, 'log').mockImplementation(() => undefined);
      const catalogLoad = vi.spyOn(ColonizationDataCatalog.prototype, 'load');
      await expect(service.loadAll()).rejects.toThrow(`HTTP 404 fetching "${path}"`);
      expect(catalogLoad).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      expect(() => service.getColonizationContractDefinitions()).toThrow('colonization contracts not loaded');
      expect(() => service.getColonizationShared()).toThrow('colonization data not loaded');
    });

  it.each(['/data/colonization/contracts.json', '/data/colonization/economy.json',
    '/data/colonization/profiles.json', '/data/colonization/settlement-focuses.json',
    '/data/ai/colonization/cloud-sites.json', '/data/ai/colonization/terminator-project.json',
    '/data/ai/colonization/outposts/jupiter.json', '/data/ai/colonization/outposts/saturn.json',
    '/data/ai/colonization/outposts/uranus.json', '/data/ai/colonization/outposts/neptune.json',
    '/data/colonization/mars-regions.json', '/data/colonization/venus-regions.json',
    '/data/colonization/venus-regions/highlands.json', '/data/colonization/venus-regions/ocean-basins.json',
    '/data/ai/colonization/poc-geography/mars.json', '/data/ai/colonization/poc-geography/venus.json',
    ...mockGeographyPaths])(
    'rejects malformed required %s without fallback or initialization', async path => {
      mockFetchFor(service, { [path]: {} });
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const catalogLoad = vi.spyOn(ColonizationDataCatalog.prototype, 'load');
      const expectedError = path.includes('/poc-geography/')
        ? `Expected one provisional map for ${path.endsWith('/mars.json') ? 'mars' : 'venus'}`
        : `in "${path}"`;
      await expect(service.loadAll()).rejects.toThrow(expectedError);
      expect(catalogLoad).not.toHaveBeenCalled();
      if (path.includes('/poc-geography/')) {
        expect(() => service.getColonizationPocGeography('mars')).toThrow('not loaded');
      }
    });

  it('waits for every required file before catalog initialization and success', async () => {
    mockFetchFor(service);
    const baseFetch = vi.mocked(fetch).getMockImplementation();
    if (!baseFetch) throw new Error('Missing test fetch');
    let release: (response: Response) => void = () => { throw new Error('Missing deferred response'); };
    const delayed = new Promise<Response>(resolve => { release = resolve; });
    let requested: () => void = () => { throw new Error('Missing request signal'); };
    const cloudSitesRequested = new Promise<void>(resolve => { requested = resolve; });
    vi.mocked(fetch).mockImplementation((url, init) => {
      if (url !== '/data/ai/colonization/cloud-sites.json') return baseFetch(url, init);
      requested();
      return delayed;
    });
    const catalogLoad = vi.spyOn(ColonizationDataCatalog.prototype, 'load');
    const success = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const loading = service.loadAll();
    await cloudSitesRequested;
    expect(catalogLoad).not.toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
    expect(() => service.getColonizationImportConversionTuning()).toThrow('colonization contracts not loaded');
    expect(() => service.getColonizationFoundingSupportTuning()).toThrow('colonization contracts not loaded');
    release({ ok: true, status: 200, json: async () => cloudSitesJson } as Response);
    await loading;
    expect(catalogLoad).toHaveBeenCalledOnce();
    expect(success).toHaveBeenCalledWith('DataService: all game data loaded');
  });
});
