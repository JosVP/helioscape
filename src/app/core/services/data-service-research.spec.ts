import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from './data.service';
import { fakeResearchNodes } from './data-service.spec-fixtures';
import { mockFetchFor } from './data-service.spec-fetch';

describe('DataService research accessors', () => {
  let service: DataService;

  beforeEach(async () => {
    service = new DataService();
    mockFetchFor(service);
    await service.loadAll();
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('returns a research node by id', () => {
    expect(service.getResearchNode('earth_launch_mercury_mission')?.displayName)
      .toBe('Launch Mercury Mission');
  });

  it('returns undefined for an unknown research node', () => {
    expect(service.getResearchNode('nonexistent')).toBeUndefined();
  });

  it('filters research nodes by planet', () => {
    const nodes = service.getResearchNodesForPlanet('earth');
    expect(nodes).toHaveLength(1);
    expect(nodes[0].id).toBe('earth_launch_mercury_mission');
  });

  it('returns all canonical research nodes', () => {
    expect(service.getAllResearchNodes()).toHaveLength(3);
  });

  it('returns authored research layout metadata', () => {
    const layout = service.getResearchLayout();
    expect(layout.hexSize).toBe(38);
    expect(layout.nodes).toHaveLength(fakeResearchNodes.length);
  });

  it('returns a research layout entry by node id', () => {
    expect(service.getResearchLayoutNode('earth_launch_mercury_mission')).toEqual({
      nodeId: 'earth_launch_mercury_mission', q: 0, r: 0, region: 'earth-center',
    });
  });

  it('temporarily returns a tech node by id', () => {
    expect(service.getTechNode('earth_launch_mercury_mission')?.displayName)
      .toBe('Launch Mercury Mission');
  });

  it('returns undefined for an unknown tech node', () => {
    expect(service.getTechNode('nonexistent')).toBeUndefined();
  });

  it('temporarily filters tech nodes by planet', () => {
    const nodes = service.getTechNodesForPlanet('earth');
    expect(nodes).toHaveLength(1);
    expect(nodes[0].id).toBe('earth_launch_mercury_mission');
    expect(service.getTechNodesForPlanet('jupiter')).toEqual([]);
  });

  it('returns a research track by id', () => {
    expect(service.getResearchTrack('moon_low_grav_medicine_track')?.displayName)
      .toBe('Low-Gravity Medicine Program');
  });

  it('returns undefined for an unknown research track', () => {
    expect(service.getResearchTrack('nonexistent')).toBeUndefined();
  });

  it('temporarily returns node-backed tracks for a planet', () => {
    const tracks = service.getResearchTracksForPlanet('moon');
    expect(tracks).toHaveLength(1);
    expect(tracks[0].id).toBe('moon_low_grav_medicine_track');
  });

  it('returns loaded research arc definitions', () => {
    expect(service.getAllResearchArcs()).toEqual([]);
  });

  it('returns authored transport unlock node ids for a mode', () => {
    expect(service.getTransportUnlockNodeIds('fusion')).toEqual(['moon_low_grav_medicine_track']);
  });
});
