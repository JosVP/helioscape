export type ColonizationSurfaceCharacter =
  | 'industrial'
  | 'agricultural'
  | 'dense'
  | 'transport'
  | 'protected_edge';

export type ColonizationConservationState = 'standard' | 'protected_edge';

/** Authored angular footprint around a region anchor on the planet sphere. */
export interface ColonizationSurfaceBounds {
  readonly latitudeRadiusDegrees: number;
  readonly longitudeRadiusDegrees: number;
  readonly rotationDegrees: number;
}

/** Small-scale visual authorship; gameplay state still selects what is visible. */
export interface ColonizationSurfaceVisualDefinition {
  readonly bounds: ColonizationSurfaceBounds;
  readonly characterOverlays: readonly ColonizationSurfaceCharacter[];
  readonly conservationState: ColonizationConservationState;
}
