import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '../data.service';
import { mockFetchFor } from '../data-service.spec-fetch';
import { loadGameData } from './game-data-loader';

describe('loadGameData', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('loads clearly labelled AI POC geography without production map gating', async () => {
    mockFetchFor(new DataService());
    const data = await loadGameData();
    expect(data.colonizationPocGeography.map(map => map.purpose)).toEqual(['poc', 'poc']);
    expect(data.colonizationMockGeography.map(map => map.purpose)).toEqual(['mock', 'mock']);
  });
});
