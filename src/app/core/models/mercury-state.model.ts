import type { MercuryDestinationId } from './mercury-destination.model';

export type MercurySlotStatus = 'locked' | 'available' | 'building' | 'operational';

export interface MercuryMinerState {
  poolCount: number;
  assignments: Record<string, number>;
}

/** Infrastructure path reserved for the post-playtest routing feature. */
export interface MercuryPath {
  id: string;
  segments: MercuryPathSegment[];
}

export interface MercuryPathSegment {
  col: number;
  row: number;
}

export interface ResourceStore {
  commonOre: number;
  rareMetals: number;
  polarVolatiles: number;
}

export interface PlacedBuilding {
  id: string;
  buildingId: string;
  col: number;
  row: number;
  status: 'building' | 'operational';
  buildProgressYears: number;
  totalBuildYears: number;
  commissionedYear?: number;
}

export interface MercuryQueueEntry {
  componentId: string;
  targetPlanet: MercuryDestinationId | 'mercury';
  progressYears: number;
  totalYears: number;
  projectId?: string;
}

/** A fabricated component travelling from Mercury to its authored destination. */
export interface MercuryComponentDelivery {
  readonly id: string;
  readonly componentId: string;
  readonly targetPlanet: MercuryDestinationId;
  readonly launchedYear: number;
  readonly arrivalYear: number;
  readonly projectId?: string;
}
