import type { ResearchOutpostPlanetId } from './colonization-outpost-world.model';

export interface ResearchOutpostConstructionProject {
  readonly kind: 'outpost_construction';
  readonly id: string;
  readonly outpostId: string;
  readonly siteId: string;
  readonly name: string;
  readonly planetId: ResearchOutpostPlanetId;
  readonly startedYear: number;
  readonly requiredComponentId: string;
  readonly completedComponentIds: readonly string[];
  readonly completedYear: number | null;
}
