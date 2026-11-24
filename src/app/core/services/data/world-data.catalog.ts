import type {
  BioComposerPlanetConfig,
  BioPhaseDef,
  BioPhasesJson,
  CultureEvent,
  KardashevMilestone,
  MoonData,
  Organism,
  OrganismTier,
  OrreryInfrastructurePreset,
  ResourceData,
  TerraformingData,
  TerraformingPlanetData,
  TerraformingPlanetId,
} from '@app/core/models';
import { freezeCultureValue } from '@app/core/models/culture-event-freeze';

export class WorldDataCatalog {
  private events: readonly CultureEvent[] = [];
  private milestones: KardashevMilestone[] = [];
  private resources: ResourceData[] = [];
  private phases: Record<string, BioPhaseDef[]> = {};
  private composer: Record<string, BioComposerPlanetConfig> = {};
  private organisms: Organism[] = [];
  private moons: MoonData[] = [];
  private terraforming: TerraformingData | null = null;
  private orreryInfrastructure: OrreryInfrastructurePreset[] = [];

  load(events: CultureEvent[], milestones: KardashevMilestone[], resources: ResourceData[],
    bio: BioPhasesJson, organisms: Organism[], moons: MoonData[], terraforming: TerraformingData,
    orreryInfrastructure: OrreryInfrastructurePreset[]): void {
    const { composerConfig, ...planetPhases } = bio;
    this.events = freezeCultureValue(structuredClone(events));
    this.milestones = milestones;
    this.resources = resources;
    this.phases = planetPhases as Record<string, BioPhaseDef[]>;
    this.composer = composerConfig ?? {};
    this.organisms = organisms;
    this.moons = moons;
    this.terraforming = terraforming;
    this.orreryInfrastructure = orreryInfrastructure;
  }

  getEvent(id: string): CultureEvent | undefined { return this.events.find((item) => item.id === id); }
  getAllEvents(): readonly CultureEvent[] { return this.events; }
  getMilestone(id: string): KardashevMilestone | undefined { return this.milestones.find((item) => item.id === id); }
  getAllMilestones(): KardashevMilestone[] { return this.milestones; }
  getResource(id: string): ResourceData | undefined { return this.resources.find((item) => item.id === id); }
  getAllResources(): ResourceData[] { return this.resources; }
  getBioPhases(id: string): BioPhaseDef[] { return this.phases[id] ?? []; }
  getComposerConfig(id: string): BioComposerPlanetConfig | null { return this.composer[id] ?? null; }
  getAllOrganisms(): Organism[] { return this.organisms; }
  getOrganismsByTier(tier: OrganismTier): Organism[] { return this.organisms.filter((item) => item.tier === tier); }

  getMoon(id: string): MoonData | undefined {
    return this.moons.find((moon) => moon.id === id);
  }

  getAllMoons(): MoonData[] { return this.moons; }
  getOrreryInfrastructure(): OrreryInfrastructurePreset[] { return this.orreryInfrastructure; }

  getTerraformingPlanet(id: TerraformingPlanetId): TerraformingPlanetData {
    const data = this.terraforming?.planets[id];
    if (!data) throw new Error(`DataService: no terraforming data for "${id}"`);
    return data;
  }

  getAllTerraformingPlanets(): TerraformingPlanetData[] {
    return this.terraforming ? Object.values(this.terraforming.planets) : [];
  }
}
