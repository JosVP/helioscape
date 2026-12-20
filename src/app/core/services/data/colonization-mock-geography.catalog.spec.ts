import { afterEach, describe, expect, it, vi } from 'vitest';
import marsEastern from '../../../../../public/data/ai/colonization/mock-geography/mars/eastern-highlands.json';
import { DataService } from '../data.service';
import { mockFetchFor } from '../data-service.spec-fetch';

describe('loaded replaceable colonization mock geography', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('loads immutable mock maps separately from provisional gameplay maps', async () => {
    const service = new DataService();
    mockFetchFor(service);
    await service.loadAll();

    const mars = service.getColonizationMockGeography('mars');
    const venus = service.getColonizationMockGeography('venus');
    expect(mars.purpose).toBe('mock');
    expect(venus.purpose).toBe('mock');
    expect(mars.regions).toHaveLength(50);
    expect(venus.regions).toHaveLength(2);
    expect(mars.regions.some(region => region.id === 'mars_elysium')).toBe(true);
    expect(service.getColonizationPocGeography('mars').purpose).toBe('poc');
    expect(service.getColonizationMockRegionSize('mars', 'mars_elysium'))
      .toMatchObject({ purpose: 'mock', read: { status: 'ready', mapId: mars.id, planetId: 'mars' } });
    expect(service.getColonizationMockRegionSize('venus', 'venus_aphrodite_basin'))
      .toMatchObject({ purpose: 'mock', read: { status: 'ready', planetId: 'venus' } });
    expect(service.getColonizationMockRegionSize('mars', 'unknown-region')).toBeUndefined();
    expect(Object.isFrozen(mars)).toBe(true);
    expect(Object.isFrozen(mars.regions[0]?.geometry)).toBe(true);
    expect(Object.isFrozen(mars.regions[0]?.projections)).toBe(true);
  });

  it('rejects malformed mock data without publishing a partial catalog', async () => {
    const service = new DataService();
    const invalid = marsEastern.map((region, index) => index === 0
      ? { ...region, projections: region.projections.map((projection, projectionIndex) =>
        projectionIndex === 0 ? { ...projection, habitabilityStars: 6 } : projection) } : region);
    mockFetchFor(service, {
      '/data/ai/colonization/mock-geography/mars/eastern-highlands.json': invalid,
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(service.loadAll()).rejects.toThrow('Invalid mock geography projection');
    expect(() => service.getColonizationMockGeography('mars')).toThrow('not loaded');
  });
});
