import { Injectable } from '@angular/core';
import type {
  MoonData,
  PlanetData,
  ResearchArcDefinition,
  ResearchEffect,
  ResearchLayoutData,
  ResearchLayoutNode,
  ResearchNode,
  TechNode,
  ResearchTrack,
  CultureEvent,
  ResourceStore,
  TerraformingData,
  TerraformingPlanetData,
  TerraformingPlanetId,
} from '@app/core/models';
import type { Organism, BioComposerPlanetConfig } from '@app/core/models';

// ---------------------------------------------------------------------------
// Inline interfaces for data types not in the model barrel.
// These describe the JSON shapes loaded at startup — not runtime state.
// ---------------------------------------------------------------------------

export interface KardashevMilestone {
  id: string;
  displayName: string;
  description: string;
  /** Human-readable condition strings (e.g. 'dyson_15_percent'). */
  conditions: string[];
  approximateYearRange: string;
  effects: ResearchEffect[];
}

export interface ResourceData {
  id: string;
  displayName: string;
  description: string;
  rarity: string;
  baseAccumulationRate: number;
  /** Hex colour string (e.g. '#8A8F98'). */
  color: string;
}

export interface MercuryBuildingEffect {
  type: 'resource_rate' | 'dyson_panels_per_year' | 'shipping_throughput_per_year';
  resourceId?: string;
  rate?: number;
  amount?: number;
}

export interface MercuryStartingBuildStep {
  order: number;
  buildingId: string;
  instruction: string;
  free: boolean;
}

export interface MercuryBuilding {
  id: string;
  displayName: string;
  description: string;
  /** Sidebar filter tab: 'buildings' | 'units' | 'upgrades' | 'space' */
  category: string;
  cost: ResourceStore;
  energyDrawGw: number;
  buildTimeYears: number;
  repeatable: boolean;
  maxInstances: number | null;
  unlockCondition: string | null;
  /** Legacy terrain-match rule. Used when allowedSlotType is absent. */
  placementRule: string;
  /**
   * Slot type this building requires. Matches MercurySlot.slotType.
   * 'any' = can go on any unlocked non-reserved tile of the correct terrain.
   * If absent, falls back to placementRule for terrain matching.
   */
  allowedSlotType?: string;
  /**
   * 2-D footprint as [colOffset, rowOffset] pairs relative to anchor.
   * Defaults to [[0,0],[1,0],[0,1],[1,1]] (2×2) when absent.
   */
  footprint?: [number, number][];
  effects: MercuryBuildingEffect[];
}

// ---------------------------------------------------------------------------
// Mercury map data
// ---------------------------------------------------------------------------

export interface MercuryTerrainRule {
  type: string;
  rowMin: number;
  rowMax: number;
}

export interface MercuryCraterOverride {
  colMin: number;
  colMax: number;
  rowMin: number;
  rowMax: number;
}

export interface MercuryNoBuildZone {
  colMin: number;
  colMax: number;
  rowMin: number;
  rowMax: number;
}

export interface MercurySlot {
  id: string;
  col: number;
  row: number;
  /**
    * 'buildable' | 'mining_location' | 'refinery' | 'factory' | 'solar_array' |
   * 'mass_driver' | 'fusion_reactor'
   */
  slotType: string;
  /** When true only the designated building type may occupy this slot. */
  reserved: boolean;
  /** Slot ids that transition LOCKED → AVAILABLE when this slot becomes operational. */
  adjacentTo: string[];
  /** Starting zone id this slot belongs to (null = not in any starting zone). */
  startingZone: string | null;
}

export interface MercuryMiningLocation {
  slotId: string;
  oreRatios: { commonOre: number; rareMetals: number; polarVolatiles: number };
  /** Human-readable ratio string for the tooltip. */
  oreRatioDisplay: string;
  adjacentRefinerySlots: string[];
}

export interface MercuryStartingZone {
  id: string;
  displayName: string;
  tagline: string;
  description: string;
  /** Bounding box of flat tiles unlocked initially (col/row inclusive). */
  seedArea: { colMin: number; colMax: number; rowMin: number; rowMax: number };
  /** Special slot ids (mines, reserved slots) that start as AVAILABLE. */
  seedSlots: string[];
}

export interface MercuryMapData {
  gridCols: number;
  gridRows: number;
  terrainRules: MercuryTerrainRule[];
  craterOverrides: MercuryCraterOverride[];
  noBuildZones?: MercuryNoBuildZone[];
  slots: MercurySlot[];
  miningLocations: MercuryMiningLocation[];
  startingZones: MercuryStartingZone[];
  startingBuildSequence?: MercuryStartingBuildStep[];
}

/**
 * An orbital component that can be queued for construction in the Mercury build queue.
 * Separate from grid buildings (MercuryBuilding) — these ship to other planets.
 */
export interface MercuryComponent {
  id: string;
  displayName: string;
  description: string;
  buildTimeYears: number;
  cost: ResourceStore;
  /** A completedTech id or earthFlag key, or null if always available. */
  unlockCondition: string | null;
  /** 1 for singleton components (e.g. ODN), null for stackable. */
  maxInstances: number | null;
  targetEffect: 'odn' | 'precipitationEngine' | 'atmosphericCatalystShip' | 'bioreactor' | 'orbital_laser' | 'skyhook' | 'orbital_relay';
}

export interface MercuryUpgrade {
  id: string;
  displayName: string;
  description: string;
  cost: ResourceStore;
  prerequisites: string[];
  effectType: 'mining_rate_multiplier' | 'refinery_yield_multiplier' | 'dyson_multiplier';
  effectValue: number;
}

export interface MercuryOverdriveTier {
  tier: 1 | 2;
  label: string;
  dysonMultiplier: number;
  penaltyPerYear: ResourceStore;
}

interface MercuryUpgradesData {
  upgrades: MercuryUpgrade[];
  overdrive: {
    tiers: MercuryOverdriveTier[];
  };
}

export interface BioPhaseDef {
  id: string;
  displayName: string;
  nominalDurationYears: number;
  actions: string[];
  requiresComponents: string[];
  requiresRequest?: string;
  /** Progress (0–1) at which the previous phase can hand off early. */
  canStartAtPreviousPercent?: number;
  spilloverTech?: string;
  /** Culture-event ID fired when this phase completes. */
  completeCeId: string;
}

/** Full shape of bio-phases.json (planet arrays + composerConfig) */
interface BioPhasesJson {
  [planetId: string]: BioPhaseDef[] | Record<string, BioComposerPlanetConfig>;
  composerConfig: Record<string, BioComposerPlanetConfig>;
}

// ---------------------------------------------------------------------------
// DataService
// ---------------------------------------------------------------------------

/**
 * Loads all static game-content JSON files at app startup.
 * Data is immutable after load — never modified at runtime.
 *
 * Call `loadAll()` from the APP_INITIALIZER token in app.config.ts so that
 * all data is available before any component renders.
 */
@Injectable({ providedIn: 'root' })
export class DataService {
  private planets: Record<string, PlanetData> = {};
  private researchNodes: ResearchNode[] = [];
  private researchLayout: ResearchLayoutData | null = null;
  private researchArcs: ResearchArcDefinition[] = [];
  private cultureEvents: CultureEvent[] = [];
  private milestones: KardashevMilestone[] = [];
  private resources: ResourceData[] = [];
  private mercuryBuildings: MercuryBuilding[] = [];
  private mercuryComponents: MercuryComponent[] = [];
  private mercuryUpgrades: MercuryUpgrade[] = [];
  private mercuryOverdriveTiers: MercuryOverdriveTier[] = [];
  private bioPhases: Record<string, BioPhaseDef[]> = {};
  private bioComposerConfig: Record<string, BioComposerPlanetConfig> = {};
  private organisms: Organism[] = [];
  private mercuryMap: MercuryMapData | null = null;
  private moonData: MoonData | null = null;
  private terraformingData: TerraformingData | null = null;

  /**
   * Fetches all game-data JSON files in parallel and stores them.
   * Throws if any file fails to load — the app must not start with partial data.
   */
  async loadAll(): Promise<void> {
    try {
      const [
        planetsArray,
        researchNodes,
        researchLayout,
        researchArcs,
        cultureEvents,
        milestones,
        resources,
        mercuryBuildings,
        bioPhasesJson,
        mercuryComponents,
        mercuryUpgrades,
        mercuryMap,
        moonData,
        terraformingData,
        organisms,
      ] = await Promise.all([
        this.fetchJson<PlanetData[]>('/data/planets.json'),
        this.fetchJson<ResearchNode[]>('/data/research-tracks.json'),
        this.fetchJson<ResearchLayoutData>('/data/research-layout.json'),
        this.fetchOptionalJson<ResearchArcDefinition[]>('/data/research-arcs.json', []),
        this.fetchJson<CultureEvent[]>('/data/culture-events.json'),
        this.fetchJson<KardashevMilestone[]>('/data/kardashev-milestones.json'),
        this.fetchJson<ResourceData[]>('/data/resources.json'),
        this.fetchJson<MercuryBuilding[]>('/data/mercury-buildings.json'),
        this.fetchJson<BioPhasesJson>('/data/bio-phases.json'),
        this.fetchJson<MercuryComponent[]>('/data/mercury-components.json'),
        this.fetchJson<MercuryUpgradesData>('/data/mercury-upgrades.json'),
        this.fetchJson<MercuryMapData>('/data/mercury-map.json'),
        this.fetchJson<MoonData>('/data/moon.json'),
        this.fetchJson<TerraformingData>('/data/terraforming.json'),
        this.fetchOptionalJson<Organism[]>('/data/bio-organisms.json', []),
      ]);

      this.planets = planetsArray.reduce(
        (acc, p) => {
          acc[p.id] = p;
          return acc;
        },
        {} as Record<string, PlanetData>,
      );
      this.researchNodes = researchNodes;
      this.researchLayout = researchLayout;
      this.researchArcs = researchArcs;
      this.cultureEvents = cultureEvents;
      this.milestones = milestones;
      this.resources = resources;
      this.mercuryBuildings = mercuryBuildings;
      // bio-phases.json has planet arrays + a composerConfig object — separate them.
      const { composerConfig, ...planetPhasesRaw } = bioPhasesJson;
      this.bioPhases = planetPhasesRaw as Record<string, BioPhaseDef[]>;
      this.bioComposerConfig = composerConfig ?? {};
      this.organisms = organisms;
      this.mercuryComponents = mercuryComponents;
      this.mercuryUpgrades = mercuryUpgrades.upgrades ?? [];
      this.mercuryOverdriveTiers = mercuryUpgrades.overdrive?.tiers ?? [];
      this.mercuryMap = mercuryMap;
      this.moonData = moonData;
      this.terraformingData = terraformingData;

      console.log('DataService: all game data loaded');
    } catch (error) {
      console.error('DataService: failed to load game data', error);
      throw error;
    }
  }

  // -------------------------------------------------------------------------
  // Planet accessors
  // -------------------------------------------------------------------------

  /**
   * Returns static data for a planet by id.
   * Throws if the id is unknown — a missing planet is always a bug.
   */
  getPlanet(id: string): PlanetData {
    const planet = this.planets[id];
    if (!planet) {
      throw new Error(`DataService: unknown planet id "${id}"`);
    }
    return planet;
  }

  getAllPlanets(): PlanetData[] {
    return Object.values(this.planets);
  }

  // -------------------------------------------------------------------------
  // Research-node accessors
  // -------------------------------------------------------------------------

  getResearchNode(id: string): ResearchNode | undefined {
    return this.researchNodes.find((node) => node.id === id);
  }

  getResearchNodesForPlanet(planetId: string): ResearchNode[] {
    return this.researchNodes.filter((node) => node.planet === planetId);
  }

  getAllResearchNodes(): ResearchNode[] {
    return this.researchNodes;
  }

  getResearchLayout(): ResearchLayoutData {
    if (!this.researchLayout) {
      throw new Error('DataService: research layout not loaded — loadAll() must complete first');
    }
    return this.researchLayout;
  }

  getResearchLayoutNode(nodeId: string): ResearchLayoutNode | undefined {
    return this.researchLayout?.nodes.find((node) => node.nodeId === nodeId);
  }

  getTechNode(id: string): TechNode | undefined {
    const node = this.getResearchNode(id);
    return node ? this.toLegacyTechNode(node) : undefined;
  }

  getTechNodesForPlanet(planetId: string): TechNode[] {
    return this.getResearchNodesForPlanet(planetId).map((node) => this.toLegacyTechNode(node));
  }

  // -------------------------------------------------------------------------
  // Research-track accessors
  // -------------------------------------------------------------------------

  getResearchTrack(id: string): ResearchTrack | undefined {
    const node = this.getResearchNode(id);
    return node ? this.toLegacyResearchTrack(node) : undefined;
  }

  getResearchTracksForPlanet(planetId: string): ResearchTrack[] {
    return this.getResearchNodesForPlanet(planetId).map((node) => this.toLegacyResearchTrack(node));
  }

  getResearchArc(id: string): ResearchArcDefinition | undefined {
    return this.researchArcs.find((arc) => arc.id === id);
  }

  getAllResearchArcs(): ResearchArcDefinition[] {
    return this.researchArcs;
  }

  // -------------------------------------------------------------------------
  // Culture-event accessors
  // -------------------------------------------------------------------------

  getCultureEvent(id: string): CultureEvent | undefined {
    return this.cultureEvents.find((e) => e.id === id);
  }

  getAllCultureEvents(): CultureEvent[] {
    return this.cultureEvents;
  }

  // -------------------------------------------------------------------------
  // Kardashev-milestone accessors
  // -------------------------------------------------------------------------

  getMilestone(id: string): KardashevMilestone | undefined {
    return this.milestones.find((m) => m.id === id);
  }

  getAllMilestones(): KardashevMilestone[] {
    return this.milestones;
  }

  // -------------------------------------------------------------------------
  // Resource accessors
  // -------------------------------------------------------------------------

  getResource(id: string): ResourceData | undefined {
    return this.resources.find((r) => r.id === id);
  }

  getAllResources(): ResourceData[] {
    return this.resources;
  }

  // -------------------------------------------------------------------------
  // Mercury-building accessors
  // -------------------------------------------------------------------------

  getMercuryBuilding(id: string): MercuryBuilding | undefined {
    return this.mercuryBuildings.find((b) => b.id === id);
  }

  getAllMercuryBuildings(): MercuryBuilding[] {
    return this.mercuryBuildings;
  }

  // -------------------------------------------------------------------------
  // Mercury-component accessors
  // -------------------------------------------------------------------------

  getMercuryComponent(id: string): MercuryComponent | undefined {
    return this.mercuryComponents.find((c) => c.id === id);
  }

  getAllMercuryComponents(): MercuryComponent[] {
    return this.mercuryComponents;
  }

  getAllMercuryUpgrades(): MercuryUpgrade[] {
    return this.mercuryUpgrades;
  }

  getMercuryUpgrade(id: string): MercuryUpgrade | undefined {
    return this.mercuryUpgrades.find((upgrade) => upgrade.id === id);
  }

  getMercuryOverdriveTier(tier: 1 | 2): MercuryOverdriveTier | undefined {
    return this.mercuryOverdriveTiers.find((entry) => entry.tier === tier);
  }

  getAllMercuryOverdriveTiers(): MercuryOverdriveTier[] {
    return this.mercuryOverdriveTiers;
  }

  // -------------------------------------------------------------------------
  // Mercury map accessors
  // -------------------------------------------------------------------------

  /**
   * Returns the full mercury map data loaded from mercury-map.json.
   * Returns null before loadAll() has completed (should not happen in normal usage).
   */
  getMercuryMapData(): MercuryMapData | null {
    return this.mercuryMap;
  }

  getMercurySlot(id: string): MercurySlot | undefined {
    return this.mercuryMap?.slots.find((s) => s.id === id);
  }

  getMercurySlotByPos(col: number, row: number): MercurySlot | undefined {
    return this.mercuryMap?.slots.find((s) => s.col === col && s.row === row);
  }

  getMercuryMiningLocation(slotId: string): MercuryMiningLocation | undefined {
    return this.mercuryMap?.miningLocations.find((m) => m.slotId === slotId);
  }

  getMercuryStartingZone(id: string): MercuryStartingZone | undefined {
    return this.mercuryMap?.startingZones.find((z) => z.id === id);
  }

  getMercuryNoBuildZones(): MercuryNoBuildZone[] {
    return this.mercuryMap?.noBuildZones ?? [];
  }

  getAllMercuryStartingZones(): MercuryStartingZone[] {
    return this.mercuryMap?.startingZones ?? [];
  }

  getMercuryStartingBuildSequence(): MercuryStartingBuildStep[] {
    const sequence = this.mercuryMap?.startingBuildSequence ?? [];
    return [...sequence].sort((a, b) => a.order - b.order);
  }

  // -------------------------------------------------------------------------
  // Bio-phase accessors
  // -------------------------------------------------------------------------

  getBioPhases(planetId: string): BioPhaseDef[] {
    return this.bioPhases[planetId] ?? [];
  }

  getBioComposerConfig(planetId: string): BioComposerPlanetConfig | null {
    return this.bioComposerConfig[planetId] ?? null;
  }

  getAllOrganisms(): Organism[] {
    return this.organisms;
  }

  getOrganismsByTier(tier: import('@app/core/models').OrganismTier): Organism[] {
    return this.organisms.filter((o) => o.tier === tier);
  }

  // -------------------------------------------------------------------------
  // Moon accessors
  // -------------------------------------------------------------------------

  getMoonData(): MoonData {
    if (!this.moonData) {
      throw new Error('DataService: moon data not loaded — loadAll() must complete first');
    }
    return this.moonData;
  }

  // -------------------------------------------------------------------------
  // Terraforming accessors
  // -------------------------------------------------------------------------

  /**
   * Returns static terraforming data for a planet.
   * Throws if unknown or if loadAll() has not completed — always a bug.
   */
  getTerraformingPlanet(planetId: TerraformingPlanetId): TerraformingPlanetData {
    const data = this.terraformingData?.planets[planetId];
    if (!data) {
      throw new Error(`DataService: no terraforming data for "${planetId}"`);
    }
    return data;
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private async fetchJson<T>(path: string): Promise<T> {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`DataService: HTTP ${response.status} fetching "${path}"`);
    }
    return response.json() as Promise<T>;
  }

  private async fetchOptionalJson<T>(path: string, fallback: T): Promise<T> {
    const response = await fetch(path);
    if (response.status === 404) {
      return fallback;
    }
    if (!response.ok) {
      throw new Error(`DataService: HTTP ${response.status} fetching "${path}"`);
    }
    return response.json() as Promise<T>;
  }

  private toLegacyTechNode(node: ResearchNode): TechNode {
    return {
      ...node,
      rpCost: 0,
      tier: node.tier,
    };
  }

  private toLegacyResearchTrack(node: ResearchNode): ResearchTrack {
    return {
      id: node.id,
      displayName: node.displayName,
      planet: node.planet,
      rpCost: 0,
      durationYears: node.durationYears,
      description: node.description,
      prerequisiteTech: node.prerequisites[0] ?? '',
      onCompleteEffects: node.effects,
    };
  }
}
