import type { PlanetId } from './planet.model';
import type { CloudSettlementFocus, SettlementIdentityPopulation } from './colonization-settlement.model';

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
  // Capacity comes from an approved authored definition, never a guessed stored default.
}

export interface ResearchOutpostSiteDefinition {
  readonly kind: 'outpost_site';
  readonly id: string;
  readonly planetId: PlanetId;
  readonly regionId: string;
  readonly discoveryEventId: string;
}

export interface ResearchOutpostRecord extends SettlementIdentityPopulation {
  readonly kind: 'outpost';
  readonly siteId: string;
  readonly establishedYear: number;
  readonly discoveryDueYear: number;
  readonly discoveryCompletedYear: number | null;
  // No ordinary focus, tier, reach connection or production fields.
}