import type {
  BioPhasesJson,
  CultureEvent,
  KardashevMilestone,
  MercuryBuilding,
  MercuryComponent,
  MercuryMapData,
  MercuryOnboardingData,
  MercuryUpgradesData,
  MoonData,
  Organism,
  PlanetData,
  ResearchArcDefinition,
  ResearchLayoutData,
  ResearchNode,
  ResourceData,
  TerraformingData,
} from '@app/core/models';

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
  mercuryUpgrades: MercuryUpgradesData;
  mercuryMap: MercuryMapData;
  mercuryOnboarding: MercuryOnboardingData;
  moon: MoonData;
  terraforming: TerraformingData;
  organisms: Organism[];
}

export async function loadGameData(): Promise<GameDataSnapshot> {
  const [planets, researchNodes, researchLayout, researchArcs, cultureEvents,
    milestones, resources, mercuryBuildings, bioPhases, mercuryComponents,
    mercuryUpgrades, mercuryMap, mercuryOnboarding, moon, terraforming, organisms] = await Promise.all([
    fetchJson<PlanetData[]>('/data/planets.json'),
    fetchJson<ResearchNode[]>('/data/research-tracks.json'),
    fetchJson<ResearchLayoutData>('/data/research-layout.json'),
    fetchOptionalJson<ResearchArcDefinition[]>('/data/research-arcs.json', []),
    fetchJson<CultureEvent[]>('/data/culture-events.json'),
    fetchJson<KardashevMilestone[]>('/data/kardashev-milestones.json'),
    fetchJson<ResourceData[]>('/data/resources.json'),
    fetchJson<MercuryBuilding[]>('/data/mercury-buildings.json'),
    fetchJson<BioPhasesJson>('/data/bio-phases.json'),
    fetchJson<MercuryComponent[]>('/data/mercury-components.json'),
    fetchJson<MercuryUpgradesData>('/data/mercury-upgrades.json'),
    fetchJson<MercuryMapData>('/data/mercury-map.json'),
    fetchJson<MercuryOnboardingData>('/data/mercury-onboarding.json'),
    fetchJson<MoonData>('/data/moon.json'),
    fetchJson<TerraformingData>('/data/terraforming.json'),
    fetchOptionalJson<Organism[]>('/data/bio-organisms.json', []),
  ]);
  return { planets, researchNodes, researchLayout, researchArcs, cultureEvents,
    milestones, resources, mercuryBuildings, bioPhases, mercuryComponents,
    mercuryUpgrades, mercuryMap, mercuryOnboarding, moon, terraforming, organisms };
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
