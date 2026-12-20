import type { ResearchOutpostConstructionProject } from './colonization-outpost-construction.model';
import type { ResearchOutpostRecord } from './colonization-site.model';
import type { PlanetId } from './planet.model';

export type ResearchOutpostPlanetId = Extract<PlanetId,
  'mars' | 'venus' | 'jupiter' | 'saturn' | 'uranus' | 'neptune'> | 'europa' | 'enceladus';
export type OuterResearchOutpostPlanetId = Exclude<ResearchOutpostPlanetId, 'mars' | 'venus'>;

export interface ResearchOutpostWorldState {
  readonly planetId: ResearchOutpostPlanetId;
  readonly researchOutposts: Readonly<Record<string, ResearchOutpostRecord>>;
  readonly researchOutpostProjects: Readonly<Record<string, ResearchOutpostConstructionProject>>;
}

export interface OuterResearchOutpostWorldState extends ResearchOutpostWorldState {
  readonly planetId: OuterResearchOutpostPlanetId;
}

export type OuterResearchOutpostWorlds = Readonly<
  Record<OuterResearchOutpostPlanetId, OuterResearchOutpostWorldState>
>;
