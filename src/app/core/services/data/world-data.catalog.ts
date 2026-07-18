import type {
  BioComposerPlanetConfig,
  BioPhaseDef,
  BioPhasesJson,
  CultureEvent,
  KardashevMilestone,
  MoonData,
  Organism,
  OrganismTier,
  ResourceData,
  TerraformingData,
  TerraformingPlanetData,
  TerraformingPlanetId,
} from '@app/core/models';

export class WorldDataCatalog {
  private events: CultureEvent[] = [];
  private milestones: KardashevMilestone[] = [];
  private resources: ResourceData[] = [];
  private phases: Record<string, BioPhaseDef[]> = {};
  private composer: Record<string, BioComposerPlanetConfig> = {};
  private organisms: Organism[] = [];
  private moon: MoonData | null = null;
  private terraforming: TerraformingData | null = null;

  load(events: CultureEvent[], milestones: KardashevMilestone[], resources: ResourceData[],
    bio: BioPhasesJson, organisms: Organism[], moon: MoonData, terraforming: TerraformingData): void {
    const { composerConfig, ...planetPhases } = bio;
    this.events = events;
    this.milestones = milestones;
    this.resources = resources;
    this.phases = planetPhases as Record<string, BioPhaseDef[]>;
    this.composer = composerConfig ?? {};
    this.organisms = organisms;
    this.moon = moon;
    this.terraforming = terraforming;
  }

  getEvent(id: string): CultureEvent | undefined { return this.events.find((item) => item.id === id); }
  getAllEvents(): CultureEvent[] { return this.events; }
  getMilestone(id: string): KardashevMilestone | undefined { return this.milestones.find((item) => item.id === id); }
  getAllMilestones(): KardashevMilestone[] { return this.milestones; }
  getResource(id: string): ResourceData | undefined { return this.resources.find((item) => item.id === id); }
  getAllResources(): ResourceData[] { return this.resources; }
  getBioPhases(id: string): BioPhaseDef[] { return this.phases[id] ?? []; }
  getComposerConfig(id: string): BioComposerPlanetConfig | null { return this.composer[id] ?? null; }
  getAllOrganisms(): Organism[] { return this.organisms; }
  getOrganismsByTier(tier: OrganismTier): Organism[] { return this.organisms.filter((item) => item.tier === tier); }

  getMoon(): MoonData {
    if (!this.moon) throw new Error('DataService: moon data not loaded — loadAll() must complete first');
    return this.moon;
  }

  getTerraformingPlanet(id: TerraformingPlanetId): TerraformingPlanetData {
    const data = this.terraforming?.planets[id];
    if (!data) throw new Error(`DataService: no terraforming data for "${id}"`);
    return data;
  }
}
