import type { GeographicPosition } from './colonization-geometry.model';

/** Presentation-only route; it does not authorize or define a Terminator project. */
export interface PocVenusVisuals {
  readonly terminatorRoute: readonly GeographicPosition[];
}
