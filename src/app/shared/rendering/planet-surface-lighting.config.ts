/** Shared surface exposure and shadow controls; atmosphere scattering remains a separate layer. */
export const DEFAULT_PLANET_SURFACE_LIGHTING = {
  enabled: true,
  // Boost sun-facing detail; the shader grades daylight toward the terminator.
  litSideBrightness: 1.5,
  darkSideShadowOpacity: 0.98,
  darkSideShadowTint: '#000000',
  // Broaden twilight while keeping the far night hemisphere fully shadowed.
  terminatorSoftness: 0.35,
  cityLightsIntensity: 1.0,
} as const;

/** Neutral sphere modelling; independent of atmospheric hue and halo strength. */
export const PLANET_SURFACE_SPHERE_SHADING = {
  daylightExponent: 2,
  limbDarkening: 0.35,
  limbSoftness: 0.85,
} as const;