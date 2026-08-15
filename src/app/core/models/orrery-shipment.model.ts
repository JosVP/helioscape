import type { MercuryDestinationId } from './mercury-destination.model';
import type { PlanetId } from './planet.model';

export type OrreryShipmentEndpointId = PlanetId | MercuryDestinationId;

export type OrreryShipmentKind = 'ship' | 'ice' | 'materials' | 'cargo';

export type OrreryShipmentPropulsionMode = 'chemical' | 'mass_driver' | 'fusion';

export type OrreryLaunchWindowPolicy = 'none' | 'earth_inner_worlds';

export interface OrreryShipmentRoute {
  readonly id: string;
  readonly kind: OrreryShipmentKind;
  readonly originPlanetId: OrreryShipmentEndpointId;
  readonly destinationPlanetId: OrreryShipmentEndpointId;
  readonly propulsionMode: OrreryShipmentPropulsionMode;
  readonly launchWindowPolicy: OrreryLaunchWindowPolicy;
}

export interface OrreryShipmentLaunchWindowState {
  readonly routeId: string;
  readonly policy: OrreryLaunchWindowPolicy;
  readonly isOpen: boolean;
  readonly currentAngleDeltaDegrees: number | null;
  readonly targetAngleDeltaDegrees: number | null;
}

export interface ActiveOrreryShipmentDot {
  readonly id: string;
  readonly routeId: string;
  readonly kind: OrreryShipmentKind;
  readonly originPlanetId: OrreryShipmentEndpointId;
  readonly destinationPlanetId: OrreryShipmentEndpointId;
  readonly propulsionMode: OrreryShipmentPropulsionMode;
  readonly launchWindowPolicy: OrreryLaunchWindowPolicy;
  readonly launchedYear: number;
  readonly arrivalYear: number;
  readonly progress: number;
}
