import type { ResearchOutpostPlanetId } from './colonization-outpost-world.model';

export interface PreparedResearchOutpostCommissionClaim {
  readonly kind: 'research_outpost_commission';
  readonly funding: 'unfunded';
  readonly projectId: string;
  readonly outpostId: string;
  readonly planetId: ResearchOutpostPlanetId;
  readonly siteId: string;
  readonly claimedYear: number;
  readonly name: string;
}
