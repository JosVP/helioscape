import type {
  PlanetData,
  ResearchArcDefinition,
  ResearchLayoutData,
  ResearchLayoutNode,
  ResearchNode,
  ResearchTrack,
  TechNode,
  TimedResearchNode,
  TransportUnlockMode,
} from '@app/core/models';
import { isTimedResearchNode } from '@app/core/models/research-track.model';

export class ResearchDataCatalog {
  private planets: Record<string, PlanetData> = {};
  private nodes: ResearchNode[] = [];
  private layout: ResearchLayoutData | null = null;
  private arcs: ResearchArcDefinition[] = [];

  load(planets: PlanetData[], nodes: ResearchNode[], layout: ResearchLayoutData,
    arcs: ResearchArcDefinition[]): void {
    this.planets = Object.fromEntries(planets.map((planet) => [planet.id, planet]));
    this.nodes = nodes;
    this.layout = layout;
    this.arcs = arcs;
  }

  getPlanet(id: string): PlanetData {
    const planet = this.planets[id];
    if (!planet) throw new Error(`DataService: unknown planet id "${id}"`);
    return planet;
  }

  getAllPlanets(): PlanetData[] { return Object.values(this.planets); }
  getResearchNode(id: string): ResearchNode | undefined { return this.nodes.find((node) => node.id === id); }
  getResearchNodesForPlanet(id: string): ResearchNode[] { return this.nodes.filter((node) => node.planet === id); }
  getAllResearchNodes(): ResearchNode[] { return this.nodes; }

  getResearchLayout(): ResearchLayoutData {
    if (!this.layout) throw new Error('DataService: research layout not loaded — loadAll() must complete first');
    return this.layout;
  }

  getResearchLayoutNode(id: string): ResearchLayoutNode | undefined {
    return this.layout?.nodes.find((node) => node.nodeId === id);
  }

  getTechNode(id: string): TechNode | undefined {
    const node = this.getResearchNode(id);
    return isTimedResearchNode(node) ? toLegacyTechNode(node) : undefined;
  }

  getTechNodesForPlanet(id: string): TechNode[] {
    return this.getResearchNodesForPlanet(id).filter(isTimedResearchNode).map(toLegacyTechNode);
  }

  getResearchTrack(id: string): ResearchTrack | undefined {
    const node = this.getResearchNode(id);
    return isTimedResearchNode(node) ? toLegacyResearchTrack(node) : undefined;
  }

  getResearchTracksForPlanet(id: string): ResearchTrack[] {
    return this.getResearchNodesForPlanet(id).filter(isTimedResearchNode).map(toLegacyResearchTrack);
  }

  getResearchArc(id: string): ResearchArcDefinition | undefined { return this.arcs.find((arc) => arc.id === id); }
  getAllResearchArcs(): ResearchArcDefinition[] { return this.arcs; }

  getTransportUnlockNodeIds(mode: TransportUnlockMode): string[] {
    return this.nodes
      .filter(isTimedResearchNode)
      .filter((node) => node.transportUnlockModes?.includes(mode))
      .map((node) => node.id);
  }
}

function toLegacyTechNode(node: TimedResearchNode): TechNode {
  return { ...node, rpCost: 0, tier: node.tier };
}

function toLegacyResearchTrack(node: TimedResearchNode): ResearchTrack {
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
