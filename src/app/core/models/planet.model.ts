/** Valid planet identifiers. */
export type PlanetId = 'earth' | 'mercury' | 'mars' | 'venus';
export type PlanetRotationDirection = 'prograde';

/** Compatibility barrel for static and runtime planet contracts. */
export type * from './planet-static.model';
export type * from './planet-state.model';
