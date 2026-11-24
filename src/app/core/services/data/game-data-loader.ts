import type {
  BioPhasesJson,
  ColonizationPlanetDefinition,
  ColonizationSharedData,
  CultureEvent,
  KardashevMilestone,
  MercuryBuilding,
  MercuryComponent,
  MercuryDestination,
  MercuryMapData,
  MercuryOnboardingData,
  MercuryUpgradesData,
  MoonData,
  Organism,
  OrreryInfrastructurePreset,
  PlanetData,
  ResearchArcDefinition,
  ResearchLayoutData,
  ResearchNode,
  ResourceData,
  TerraformingData,
} from '@app/core/models';
import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import { loadColonizationContracts } from './colonization-contract-loader';
import { loadColonizationPlanet } from './colonization-region-loader';

export interface GameDataSnapshot {
  planets: PlanetData[];
  researchNodes: ResearchNode[];
  researchLayout: ResearchLayoutData;
  researchArcs: ResearchArcDefinition[];
  cultureEvents: CultureEvent[];
  milestones: KardashevMilestone[];
  resources: ResourceData[];
  mercuryBuildings: MercuryBuilding[];
  bioPhases: BioPhasesJson;
  mercuryComponents: MercuryComponent[];
  mercuryDestinations: MercuryDestination[];
  mercuryUpgrades: MercuryUpgradesData;
  mercuryMap: MercuryMapData;
  mercuryOnboarding: MercuryOnboardingData;
  moons: MoonData[];
  terraforming: TerraformingData;
  organisms: Organism[];
  orreryInfrastructure: OrreryInfrastructurePreset[];
  colonizationShared: ColonizationSharedData;
  colonizationPlanets: ColonizationPlanetDefinition[];
  colonizationContracts: ColonizationContractDefinitions;
}

export async function loadGameData(): Promise<GameDataSnapshot> {
  const [innerPlanets, outerPlanets, researchNodes, researchLayout, researchArcs, baseCultureEvents,
    marsCultureEvents, venusCultureEvents,
    milestones, resources, mercuryBuildings, bioPhases, mercuryComponents, mercuryDestinations,
    mercuryUpgrades, mercuryMap, mercuryOnboarding, moons, terraforming, organisms, orreryInfrastructure,
    colonizationShared, marsColonization, venusColonization, colonizationContracts] = await Promise.all([
    fetchJson<PlanetData[]>('/data/planets.json'),
    Promise.all(['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
      .map((id) => fetchJson<PlanetData>(`/data/planets/${id}.json`))),
    fetchJson<ResearchNode[]>('/data/research-tracks.json'),
    fetchJson<ResearchLayoutData>('/data/research-layout.json'),
    fetchOptionalJson<ResearchArcDefinition[]>('/data/research-arcs.json', []),
    fetchJson<CultureEvent[]>('/data/culture-events.json'),
    fetchJson<CultureEvent[]>('/data/culture-events/colonization-mars.json'),
    fetchJson<CultureEvent[]>('/data/culture-events/colonization-venus.json'),
    fetchJson<KardashevMilestone[]>('/data/kardashev-milestones.json'),
    fetchJson<ResourceData[]>('/data/resources.json'),
    fetchJson<MercuryBuilding[]>('/data/mercury-buildings.json'),
    fetchJson<BioPhasesJson>('/data/bio-phases.json'),
    fetchJson<MercuryComponent[]>('/data/mercury-components.json'),
    fetchJson<MercuryDestination[]>('/data/mercury-destinations.json'),
    fetchJson<MercuryUpgradesData>('/data/mercury-upgrades.json'),
    fetchJson<MercuryMapData>('/data/mercury-map.json'),
    fetchJson<MercuryOnboardingData>('/data/mercury-onboarding.json'),
    fetchJson<MoonData[]>('/data/moon.json'),
    fetchJson<TerraformingData>('/data/terraforming.json'),
    fetchOptionalJson<Organism[]>('/data/bio-organisms.json', []),
    fetchJson<OrreryInfrastructurePreset[]>('/data/orrery-infrastructure.json'),
    fetchJson<ColonizationSharedData>('/data/colonization/shared.json'),
    loadColonizationPlanet('mars'),
    loadColonizationPlanet('venus'),
    loadColonizationContracts(),
  ]);
  const planets = [...innerPlanets, ...outerPlanets];
  const cultureEvents = [...baseCultureEvents, ...marsCultureEvents, ...venusCultureEvents];
  return { planets, researchNodes, researchLayout, researchArcs, cultureEvents,
    milestones, resources, mercuryBuildings, bioPhases, mercuryComponents, mercuryDestinations,
    mercuryUpgrades, mercuryMap, mercuryOnboarding, moons, terraforming, organisms, orreryInfrastructure,
    colonizationShared, colonizationPlanets: [marsColonization, venusColonization], colonizationContracts };
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`DataService: HTTP ${response.status} fetching "${path}"`);
  return response.json() as Promise<T>;
}
async function fetchOptionalJson<T>(path: string, fallback: T): Promise<T> {
  const response = await fetch(path);
  if (response.status === 404) return fallback;
  if (!response.ok) throw new Error(`DataService: HTTP ${response.status} fetching "${path}"`);
  return response.json() as Promise<T>;
}

