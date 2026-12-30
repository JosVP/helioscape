import { vi } from 'vitest';
import colonizationSharedJson from '../../../../public/data/colonization/shared.json';
import colonizationContractsJson from '../../../../public/data/colonization/contracts.json';
import colonizationEconomyJson from '../../../../public/data/colonization/economy.json';
import colonizationProfilesJson from '../../../../public/data/colonization/profiles.json';
import colonizationFocusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import colonizationCloudSitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import colonizationTerminatorJson from '../../../../public/data/ai/colonization/terminator-project.json';
import marsOutpostsJson from '../../../../public/data/ai/colonization/outposts/mars.json';
import venusOutpostsJson from '../../../../public/data/ai/colonization/outposts/venus.json';
import jupiterOutpostsJson from '../../../../public/data/ai/colonization/outposts/jupiter.json';
import saturnOutpostsJson from '../../../../public/data/ai/colonization/outposts/saturn.json';
import uranusOutpostsJson from '../../../../public/data/ai/colonization/outposts/uranus.json';
import neptuneOutpostsJson from '../../../../public/data/ai/colonization/outposts/neptune.json';
import europaOutpostsJson from '../../../../public/data/ai/colonization/outposts/europa.json';
import enceladusOutpostsJson from '../../../../public/data/ai/colonization/outposts/enceladus.json';
import colonizationNaturalGrowthJson from '../../../../public/data/colonization/natural-growth.json';
import marsPocGeographyJson from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import venusPocGeographyJson from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import marsMockGeographyJson from '../../../../public/data/ai/colonization/mock-geography/mars.json';
import venusMockGeographyJson from '../../../../public/data/ai/colonization/mock-geography/venus.json';
import marsMockNorthern from '../../../../public/data/ai/colonization/mock-geography/mars/northern-plains.json';
import marsMockEastern from '../../../../public/data/ai/colonization/mock-geography/mars/eastern-highlands.json';
import marsMockSouthern from '../../../../public/data/ai/colonization/mock-geography/mars/southern-basins.json';
import marsMockWestern from '../../../../public/data/ai/colonization/mock-geography/mars/western-highlands.json';
import marsMockOne from '../../../../public/data/ai/colonization/mock-geography/mars/provisional-sectors-1.json';
import marsMockTwo from '../../../../public/data/ai/colonization/mock-geography/mars/provisional-sectors-2.json';
import marsMockThree from '../../../../public/data/ai/colonization/mock-geography/mars/provisional-sectors-3.json';
import venusMockHighlands from '../../../../public/data/ai/colonization/mock-geography/venus/highlands.json';
import venusMockBasins from '../../../../public/data/ai/colonization/mock-geography/venus/ocean-basins.json';
import marsColonizationJson from '../../../../public/data/colonization/mars.json';
import marsRegionsManifestJson from '../../../../public/data/colonization/mars-regions.json';
import easternMarsRegionsJson from '../../../../public/data/colonization/mars-regions/eastern-highlands.json';
import northernMarsRegionsJson from '../../../../public/data/colonization/mars-regions/northern-plains.json';
import southernMarsRegionsJson from '../../../../public/data/colonization/mars-regions/southern-basins.json';
import westernMarsRegionsJson from '../../../../public/data/colonization/mars-regions/western-highlands.json';
import provisionalMarsOne from '../../../../public/data/ai/colonization/mars-regions/provisional-sectors-1.json';
import provisionalMarsTwo from '../../../../public/data/ai/colonization/mars-regions/provisional-sectors-2.json';
import provisionalMarsThree from '../../../../public/data/ai/colonization/mars-regions/provisional-sectors-3.json';
import venusColonizationJson from '../../../../public/data/colonization/venus.json';
import venusRegionsManifestJson from '../../../../public/data/colonization/venus-regions.json';
import venusHighlandsJson from '../../../../public/data/colonization/venus-regions/highlands.json';
import venusOceanBasinsJson from '../../../../public/data/colonization/venus-regions/ocean-basins.json';
import marsCultureEventsJson from '../../../../public/data/culture-events/colonization-mars.json';
import venusCultureEventsJson from '../../../../public/data/culture-events/colonization-venus.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import orreryInfrastructureJson from '../../../../public/data/orrery-infrastructure.json';
import type { DataService } from './data.service';
import {
  fakeCultureEvents, fakeMilestones, fakeOuterPlanets, fakePlanets, fakeResearchNodes,
  fakeResources,
} from './data-service.spec-fixtures';

export const mockGeographyPaths = [
  '/data/ai/colonization/mock-geography/mars.json',
  '/data/ai/colonization/mock-geography/venus.json',
  '/data/ai/colonization/mock-geography/mars/northern-plains.json',
  '/data/ai/colonization/mock-geography/mars/eastern-highlands.json',
  '/data/ai/colonization/mock-geography/mars/southern-basins.json',
  '/data/ai/colonization/mock-geography/mars/western-highlands.json',
  '/data/ai/colonization/mock-geography/mars/provisional-sectors-1.json',
  '/data/ai/colonization/mock-geography/mars/provisional-sectors-2.json',
  '/data/ai/colonization/mock-geography/mars/provisional-sectors-3.json',
  '/data/ai/colonization/mock-geography/venus/highlands.json',
  '/data/ai/colonization/mock-geography/venus/ocean-basins.json',
] as const;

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
      clusters: [{ id: 'science', displayName: 'Science', anchor: { q: 0, r: -2 } }],
      bands: [{ tier: 1, displayName: 'Foundations', startR: -1 }, { tier: 2, displayName: 'Applications', startR: 2 },
        { tier: 3, displayName: 'Engineering', startR: 4 }],
      nodes: fakeResearchNodes.map((node, index) => ({
        nodeId: node.id, q: index * 2, r: 0, clusterId: 'science',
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
    '/data/mercury-upgrades.json': { upgrades: [], overdrive: { tiers: [] },
      molecularFabrication: { mercuryMinedResourceCostMultiplier: 0.9 } },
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
      description: 'Test moon description.', facilities: [] },
    { id: 'europa', displayName: 'Europa', facilities: [] },
    { id: 'enceladus', displayName: 'Enceladus', facilities: [] }],
    '/data/terraforming.json': terraformingJson,
    '/data/orrery-infrastructure.json': orreryInfrastructureJson,
    '/data/colonization/shared.json': colonizationSharedJson,
    '/data/colonization/contracts.json': colonizationContractsJson,
    '/data/colonization/economy.json': colonizationEconomyJson,
    '/data/colonization/profiles.json': colonizationProfilesJson,
    '/data/colonization/settlement-focuses.json': colonizationFocusesJson,
    '/data/ai/colonization/cloud-sites.json': colonizationCloudSitesJson,
    '/data/ai/colonization/terminator-project.json': colonizationTerminatorJson,
    '/data/ai/colonization/outposts/mars.json': marsOutpostsJson,
    '/data/ai/colonization/outposts/venus.json': venusOutpostsJson,
    '/data/ai/colonization/outposts/jupiter.json': jupiterOutpostsJson,
    '/data/ai/colonization/outposts/saturn.json': saturnOutpostsJson,
    '/data/ai/colonization/outposts/uranus.json': uranusOutpostsJson,
    '/data/ai/colonization/outposts/neptune.json': neptuneOutpostsJson,
    '/data/ai/colonization/outposts/europa.json': europaOutpostsJson,
    '/data/ai/colonization/outposts/enceladus.json': enceladusOutpostsJson,
    '/data/colonization/natural-growth.json': colonizationNaturalGrowthJson,
    '/data/ai/colonization/poc-geography/mars.json': marsPocGeographyJson,
    '/data/ai/colonization/poc-geography/venus.json': venusPocGeographyJson,
    '/data/ai/colonization/mock-geography/mars.json': marsMockGeographyJson,
    '/data/ai/colonization/mock-geography/venus.json': venusMockGeographyJson,
    '/data/ai/colonization/mock-geography/mars/northern-plains.json': marsMockNorthern,
    '/data/ai/colonization/mock-geography/mars/eastern-highlands.json': marsMockEastern,
    '/data/ai/colonization/mock-geography/mars/southern-basins.json': marsMockSouthern,
    '/data/ai/colonization/mock-geography/mars/western-highlands.json': marsMockWestern,
    '/data/ai/colonization/mock-geography/mars/provisional-sectors-1.json': marsMockOne,
    '/data/ai/colonization/mock-geography/mars/provisional-sectors-2.json': marsMockTwo,
    '/data/ai/colonization/mock-geography/mars/provisional-sectors-3.json': marsMockThree,
    '/data/ai/colonization/mock-geography/venus/highlands.json': venusMockHighlands,
    '/data/ai/colonization/mock-geography/venus/ocean-basins.json': venusMockBasins,
    '/data/colonization/mars.json': marsColonizationJson,
    '/data/colonization/mars-regions.json': marsRegionsManifestJson,
    '/data/colonization/mars-regions/eastern-highlands.json': easternMarsRegionsJson,
    '/data/colonization/mars-regions/northern-plains.json': northernMarsRegionsJson,
    '/data/colonization/mars-regions/southern-basins.json': southernMarsRegionsJson,
    '/data/colonization/mars-regions/western-highlands.json': westernMarsRegionsJson,
    '/data/ai/colonization/mars-regions/provisional-sectors-1.json': provisionalMarsOne,
    '/data/ai/colonization/mars-regions/provisional-sectors-2.json': provisionalMarsTwo,
    '/data/ai/colonization/mars-regions/provisional-sectors-3.json': provisionalMarsThree,
    '/data/colonization/venus.json': venusColonizationJson,
    '/data/colonization/venus-regions.json': venusRegionsManifestJson,
    '/data/colonization/venus-regions/highlands.json': venusHighlandsJson,
    '/data/colonization/venus-regions/ocean-basins.json': venusOceanBasinsJson,
    ...overrides,
  };
  vi.stubGlobal('fetch', vi.fn((url: string) => {
    const body = defaults[url];
    if (body === undefined) return Promise.resolve({ ok: false, status: 404 } as Response);
    return Promise.resolve({ ok: true, status: 200,
      json: () => Promise.resolve(body) } as Response);
  }));
}
