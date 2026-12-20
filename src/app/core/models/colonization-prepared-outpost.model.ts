import type { ResearchOutpostPlanetId } from './colonization-outpost-world.model';
import type { ResearchOutpostSiteDefinition } from './colonization-site.model';
import type { ResearchOutpostProjectDefinition } from './colonization-special-project.model';
import type { CultureEvent } from './culture-event.model';
import type { MercuryDestination } from './mercury-destination.model';

export type ResearchOutpostHazardBand = 'supported' | 'hostile' | 'extreme';

export interface ResearchOutpostPosition {
  readonly latitudeDegrees: number;
  readonly longitudeDegrees: number;
}

export interface ResearchOutpostIncludedSupportNeeds {
  readonly foodTonnesPerYear: number;
  readonly componentsTonnesPerYear: number;
}

export interface ResearchOutpostFindingDefinition {
  readonly id: string;
  readonly yearsAfterCommissioning: number;
  readonly cultureEventId: string;
}

export interface PreparedResearchOutpostSite {
  readonly definition: ResearchOutpostSiteDefinition;
  readonly project: ResearchOutpostProjectDefinition;
  readonly displayName: string;
  readonly description: string;
  readonly position: ResearchOutpostPosition;
  readonly deploymentPlatform?: 'surface_outpost' | 'orbital_station' | 'atmospheric_platform';
  readonly hazardBand: ResearchOutpostHazardBand;
  readonly componentId: string;
  readonly componentDisplayName: string;
  readonly componentDescription: string;
  readonly componentIcon: string;
  readonly includedSupportNeeds: ResearchOutpostIncludedSupportNeeds;
  readonly findings: readonly ResearchOutpostFindingDefinition[];
}

/** Provisional authoring remains visible to all readers; it is not release geography. */
export interface PreparedResearchOutpostPlanetData {
  readonly purpose: 'poc';
  readonly notice: string;
  readonly planetId: ResearchOutpostPlanetId;
  readonly sites: readonly PreparedResearchOutpostSite[];
  readonly cultureEvents?: readonly CultureEvent[];
  readonly destination?: MercuryDestination;
}
