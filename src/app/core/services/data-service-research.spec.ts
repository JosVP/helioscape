import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from './data.service';
import { fakeResearchNodes } from './data-service.spec-fixtures';
import { mockFetchFor } from './data-service.spec-fetch';
import researchNodes from '../../../../public/data/research-tracks.json';
import researchLayout from '../../../../public/data/research-layout.json';
import researchArcs from '../../../../public/data/research-arcs.json';
import cultureEvents from '../../../../public/data/culture-events.json';
import terraforming from '../../../../public/data/terraforming.json';

describe('DataService research accessors', () => {
  let service: DataService;

  beforeEach(async () => {
    service = new DataService();
    mockFetchFor(service);
    await service.loadAll();
  });

  describe('DataService authored research references', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('loads the playable catalogue with matching layout, timed adapters and science arc sources', async () => {
      const service = new DataService();
      mockFetchFor(service, {
        '/data/research-tracks.json': researchNodes,
        '/data/research-layout.json': researchLayout,
        '/data/research-arcs.json': researchArcs,
        '/data/culture-events.json': cultureEvents,
        '/data/terraforming.json': terraforming,
      });
      await service.loadAll();

      const nodes = service.getAllResearchNodes();
      expect(new Set(service.getResearchLayout().nodes.map(entry => entry.nodeId)))
        .toEqual(new Set(nodes.map(node => node.id)));
      for (const node of nodes) {
        if (node.automaticMilestone || node.openingAction) {
          expect(service.getResearchTrack(node.id)).toBeUndefined();
          expect(service.getTechNode(node.id)).toBeUndefined();
        }
        for (const id of [...node.prerequisites, ...node.spilloverPrerequisites, ...node.anyOfPrerequisites ?? []]) {
          expect(service.getTechNode(id), `${node.id} prerequisite ${id}`).toBeDefined();
        }
      }
      expect(service.getTransportUnlockNodeIds('fusion')).toEqual(['earth_fusion_drives']);
      expect(service.getTechNode('earth_fusion_drives')?.prerequisites).toEqual(['earth_fusion_science']);
      for (const arc of service.getAllResearchArcs()) {
        for (const finding of arc.knownFindings) {
          const source = service.getResearchNode(finding.requirement.slice('node:'.length));
          expect(source?.arcIds, `${arc.id}/${finding.id} source`).toContain(arc.id);
          if (finding.eventId) expect(service.getCultureEvent(finding.eventId)).toBeDefined();
        }
      }
    });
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
      nodeId: 'earth_launch_mercury_mission', q: 0, r: 0, clusterId: 'science',
    });
  });

  it('keeps the opening action out of the tech and timed-track adapters', () => {
    expect(service.getTechNode('earth_launch_mercury_mission')).toBeUndefined();
    expect(service.getResearchTrack('earth_launch_mercury_mission')).toBeUndefined();
    expect(service.getResearchTracksForPlanet('earth')).toEqual([]);
  });

  it('returns undefined for an unknown tech node', () => {
    expect(service.getTechNode('nonexistent')).toBeUndefined();
  });

  it('temporarily filters tech nodes by planet', () => {
    const nodes = service.getTechNodesForPlanet('mars');
    expect(nodes).toHaveLength(1);
    expect(nodes[0].id).toBe('mars_polar_detonation');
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

  it('rejects an invalid live coverage threshold on a timed study', async () => {
    const [mission, mars, moon] = fakeResearchNodes;
    mockFetchFor(service, {
      '/data/research-tracks.json': [mission, mars, { ...moon, requiredDysonCoveragePercent: 101 }],
    });

    await expect(service.loadAll()).rejects.toThrow('invalid Dyson coverage requirement');
  });
  it('rejects a fabricated research-node finding in an outpost-only ongoing record', async () => {
    mockFetchFor(service, { '/data/research-arcs.json': [{ id: 'understanding_the_universe',
      displayName: 'Universe', description: 'Ongoing', type: 'open', progressMode: 'ongoing',
      recordSource: 'outposts', nodeIds: ['mars_polar_detonation'], knownFindings: [] }] });
    await expect(service.loadAll()).rejects.toThrow('invalid ongoing record source');
    expect(service.getAllResearchArcs()).toEqual([]);
  });

  it.each(['collision', 'unknown cluster', 'omission'])('rejects a layout %s before replacing the catalogue', async (reason) => {
    const layout = service.getResearchLayout();
    const [first, second, ...rest] = layout.nodes;
    const nodes = reason === 'omission' ? [first, ...rest] : [
      first, reason === 'collision' ? { ...second, q: first.q, r: first.r } : { ...second, clusterId: 'missing' }, ...rest,
    ];
    mockFetchFor(service, { '/data/research-layout.json': { ...layout, nodes } });
    await expect(service.loadAll()).rejects.toThrow('research layout');
    expect(service.getResearchLayout()).toEqual(layout);
  });

  it('rejects Earth outcome metadata on a non-Earth study before replacing the catalogue', async () => {
    const [mission, mars, moon] = fakeResearchNodes;
    mockFetchFor(service, { '/data/research-tracks.json': [mission, mars, { ...moon,
      earthOutcome: { title: 'Earth', description: 'Outcome', imagePath: '/assets/earth.svg' } }] });
    await expect(service.loadAll()).rejects.toThrow('invalid Earth outcome');
    expect(service.getResearchNode(moon.id)).toEqual(moon);
  });

  it.each([
    { case: 'missing', prerequisites: ['removed'], error: 'invalid prerequisite' },
    { case: 'self', prerequisites: ['moon_low_grav_medicine_track'], error: 'invalid prerequisite' },
    { case: 'cycle', prerequisites: ['mars_polar_detonation'], error: 'cyclic prerequisites' },
    { case: 'duplicate', prerequisites: ['mars_polar_detonation', 'mars_polar_detonation'], error: 'duplicate prerequisites' },
    { case: 'empty any-of', prerequisites: [], anyOfPrerequisites: [], error: 'empty any-of' },
  ])('rejects $case at data load before replacing the current catalogue', async (testCase) => {
    const [mission, mars, moon] = fakeResearchNodes;
    mockFetchFor(service, {
      '/data/research-tracks.json': [
        mission,
        testCase.case === 'cycle' ? { ...mars, prerequisites: [moon.id] } : mars,
        { ...moon, prerequisites: testCase.prerequisites, anyOfPrerequisites: testCase.anyOfPrerequisites },
      ],
    });
    await expect(service.loadAll()).rejects.toThrow(testCase.error);
    expect(service.getResearchNode(moon.id)).toEqual(moon);
  });
});
