import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from './data.service';
import { mockFetchFor } from './data-service.spec-fetch';

describe('DataService loading', () => {
  let service: DataService;

  beforeEach(() => { service = new DataService(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('creates the service', () => { expect(service).toBeTruthy(); });

  it('fetches all JSON files and logs success', async () => {
    mockFetchFor(service);
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const fetchMock = vi.mocked(fetch);
    await service.loadAll();
    expect(fetchMock).toHaveBeenCalledTimes(33);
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
});
