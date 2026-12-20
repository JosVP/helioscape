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
  paidCost: Readonly<ResourceStore>;
  status: 'building' | 'operational';
  /** Progress is stored as whole-month increments expressed in game years. */
  buildProgressYears: number;
  totalBuildYears: number;
  commissionedYear?: number;
}

export interface MercuryQueueEntry {
  id: string;
  componentId: string;
  targetPlanet: MercuryDestinationId | 'mercury';
  paidCost: Readonly<ResourceStore>;
  /** Progress is stored in work-years and can include fractional months from factory speed. */
  progressYears: number;
  totalYears: number;
  /** Shared identity for a cancellable normal multi-package order. */
  orderId?: string;
  /** Once true, the complete normal order is no longer refundable. */
  orderStarted?: true;
  projectId?: string;
  projectKind?: MercuryProjectKind;
}

export type MercuryProjectKind =
  | 'cloud_settlement' | 'terminator' | 'research_outpost' | 'terminator_propulsion';

/** A fabricated component travelling from Mercury to its authored destination. */
export interface MercuryComponentDelivery {
  readonly id: string;
  readonly componentId: string;
  readonly targetPlanet: MercuryDestinationId;
  readonly launchedYear: number;
  readonly launchedMonth: number;
  readonly arrivalYear: number;
  readonly arrivalMonth: number;
  readonly projectId?: string;
  readonly projectKind?: MercuryProjectKind;
}
