import { InjectionToken } from '@angular/core';
import type { OrreryShipmentPropulsionMode } from '@app/core/models';

export interface VisualOrbitDefinition {
  readonly orbitalPeriodYears: number;
  readonly initialAngleRadians: number;
  readonly orbitalRadiusAu: number;
}

export type InnerOrreryPlanetId = 'mercury' | 'venus' | 'earth' | 'mars';
export type VisualOrbitDefinitions = Readonly<Record<InnerOrreryPlanetId, VisualOrbitDefinition>>;

export const ORRERY_SHIPMENT_ORBITS = new InjectionToken<VisualOrbitDefinitions>(
  'ORRERY_SHIPMENT_ORBITS',
);

export const SHIPMENT_SPEEDS_KM_S: Readonly<Record<OrreryShipmentPropulsionMode, number>> = {
  chemical: 30,
  mass_driver: 45,
  fusion: 250,
};

/** Visual orbital time represented by one game year. Kept in sync with the orrery frame rate. */
export const ORRERY_ORBITAL_YEARS_PER_GAME_YEAR = 0.0267380304;
export const ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR =
  Math.PI * 2 * ORRERY_ORBITAL_YEARS_PER_GAME_YEAR;
export const ORRERY_ORBIT_EPOCH_GAME_YEAR = 2033;
export const EARTH_CARGO_SELF_SUFFICIENCY_THRESHOLD = 100;

export const EARTH_ROUTE_WINDOW_TOLERANCE_DEGREES = 4;
export const FUSION_CARGO_LAUNCH_INTERVAL_YEARS = 8;
