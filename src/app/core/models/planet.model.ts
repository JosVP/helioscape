/** Valid planet identifiers. */
export type PlanetId = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn'
  | 'uranus' | 'neptune' | 'pluto';
export type PlanetRotationDirection = 'prograde' | 'retrograde';

/** Compatibility barrel for static and runtime planet contracts. */
export type * from './planet-static.model';
export type * from './planet-state.model';
