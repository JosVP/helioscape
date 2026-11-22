import { vi } from 'vitest';
import colonizationSharedJson from '../../../../public/data/colonization/shared.json';
import marsColonizationJson from '../../../../public/data/colonization/mars.json';
import marsRegionsManifestJson from '../../../../public/data/colonization/mars-regions.json';
import easternMarsRegionsJson from '../../../../public/data/colonization/mars-regions/eastern-highlands.json';
import northernMarsRegionsJson from '../../../../public/data/colonization/mars-regions/northern-plains.json';
import southernMarsRegionsJson from '../../../../public/data/colonization/mars-regions/southern-basins.json';
import westernMarsRegionsJson from '../../../../public/data/colonization/mars-regions/western-highlands.json';
import venusColonizationJson from '../../../../public/data/colonization/venus.json';
import marsCultureEventsJson from '../../../../public/data/culture-events/colonization-mars.json';
import venusCultureEventsJson from '../../../../public/data/culture-events/colonization-venus.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import orreryInfrastructureJson from '../../../../public/data/orrery-infrastructure.json';
import type { DataService } from './data.service';
import {
  fakeCultureEvents, fakeMilestones, fakeOuterPlanets, fakePlanets, fakeResearchNodes,
  fakeResources,
} from './data-service.spec-fixtures';

export function mockFetchFor(_service: DataService,
  overrides: Record<string, unknown> = {}): void {
  const defaults: Record<string, unknown> = {
    '/data/planets.json': fakePlanets,
    '/data/planets/jupiter.json': fakeOuterPlanets.jupiter,
    '/data/planets/saturn.json': fakeOuterPlanets.saturn,
    '/data/planets/uranus.json': fakeOuterPlanets.uranus,
    '/data/planets/neptune.json': fakeOuterPlanets.neptune,
    '/data/planets/pluto.json': fakeOuterPlanets.pluto,
    '/data/research-tracks.json': fakeResearchNodes,
    '/data/research-layout.json': {
      hexSize: 38, hexGap: 12,
      regions: [{ id: 'earth-center', displayName: 'Earth', anchor: { q: 0, r: 0 } }],
      nodes: fakeResearchNodes.map((node, index) => ({
        nodeId: node.id, q: index * 2, r: 0, region: 'earth-center',
      })),
    },
    '/data/research-arcs.json': [],
    '/data/culture-events.json': fakeCultureEvents,
    '/data/culture-events/colonization-mars.json': marsCultureEventsJson,
    '/data/culture-events/colonization-venus.json': venusCultureEventsJson,
    '/data/kardashev-milestones.json': fakeMilestones,
    '/data/resources.json': fakeResources,
    '/data/mercury-buildings.json': [],
    '/data/mercury-components.json': [],
    '/data/mercury-destinations.json': [],
    '/data/mercury-upgrades.json': { upgrades: [], overdriveTiers: [] },
    '/data/bio-phases.json': {},
    '/data/mercury-map.json': {
      gridCols: 128, gridRows: 128, terrainRules: [], craterOverrides: [], slots: [],
      miningLocations: [], startingZones: [],
    },
    '/data/mercury-onboarding.json': {
      intro: { title: 'Mercury Base', body: 'Test introduction.' }, steps: [],
      outro: { title: 'Next Objective', body: 'Build a mass driver.' },
    },
    '/data/moon.json': [{ id: 'moon', displayName: 'Moon', subtitle: 'Artemis Base',
      description: 'Test moon description.', facilities: [] }],
    '/data/terraforming.json': terraformingJson,
    '/data/orrery-infrastructure.json': orreryInfrastructureJson,
    '/data/colonization/shared.json': colonizationSharedJson,
    '/data/colonization/mars.json': marsColonizationJson,
    '/data/colonization/mars-regions.json': marsRegionsManifestJson,
    '/data/colonization/mars-regions/eastern-highlands.json': easternMarsRegionsJson,
    '/data/colonization/mars-regions/northern-plains.json': northernMarsRegionsJson,
    '/data/colonization/mars-regions/southern-basins.json': southernMarsRegionsJson,
    '/data/colonization/mars-regions/western-highlands.json': westernMarsRegionsJson,
    '/data/colonization/venus.json': venusColonizationJson,
    ...overrides,
  };
  vi.stubGlobal('fetch', vi.fn((url: string) => {
    const body = defaults[url];
    if (body === undefined) return Promise.resolve({ ok: false, status: 404 } as Response);
    return Promise.resolve({ ok: true, status: 200,
      json: () => Promise.resolve(body) } as Response);
  }));
}
