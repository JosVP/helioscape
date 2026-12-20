import type { ResearchOutpostPlanetId } from './colonization-outpost-world.model';
import type { CloudSettlementFocus, SettlementIdentityPopulation } from './colonization-settlement.model';
import type { TerminatorPropulsionState } from './terminator-propulsion.model';

export interface EngineeredSiteCharacteristics {
  readonly fertility: 3;
  readonly habitability: 3;
  readonly minerals: 0;
}

export interface CloudSiteDefinition {
  readonly kind: 'cloud_site';
  readonly id: string;
  readonly planetId: 'venus';
  readonly characteristics: EngineeredSiteCharacteristics;
  readonly allowedFocuses: readonly CloudSettlementFocus[];
}

/** Commissioned residents only; unborn projects do not have settlement population. */
export interface TerminatorCityRecord extends SettlementIdentityPopulation {
  readonly kind: 'terminator';
  readonly planetId: 'venus';
  readonly routeId: string;
  readonly commissionedYear: number;
  readonly expansionModules: number;
  readonly propulsion: TerminatorPropulsionState;
  // Capacity comes from an approved authored definition, never a guessed stored default.
}

export interface ResearchOutpostSiteDefinition {
  readonly kind: 'outpost_site';
  readonly id: string;
  readonly planetId: ResearchOutpostPlanetId;
  readonly regionId: string;
  readonly discoveryEventId: string;
}

export interface ResearchOutpostFindingRecord {
  readonly id: string;
  readonly cultureEventId: string;
  readonly dueYear: number;
  readonly completedYear: number | null;
}

export interface ResearchOutpostRecord extends SettlementIdentityPopulation<ResearchOutpostPlanetId> {
  readonly kind: 'outpost';
  readonly planetId: ResearchOutpostPlanetId;
  readonly siteId: string;
  readonly establishedYear: number;
  readonly findings: readonly ResearchOutpostFindingRecord[];
  // No ordinary focus, tier, reach connection or production fields.
}