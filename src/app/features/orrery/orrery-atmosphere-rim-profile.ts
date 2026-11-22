/** Widths are fractions of body radius, not of the larger billboard. */
export const ATMOSPHERE_RIM_PROFILE = {
  radiusFraction: 0.4,
  innerWidth: 0.02,
  outerWidth: 0.045,
  coreWidth: 0.006,
  haloWeight: 0.55,
  shadowSideGain: 0.12,
} as const;

/** Medium-width light at the silhouette, not a haze layer over the planet's face. */
export function sampleAtmosphereRimAlpha(
  radiusRatio: number,
  sunFacingAmount: number,
  thickness: number,
): number {
  if (!(thickness > 0)) return 0;
  const widthScale = Math.sqrt(Math.min(thickness, 4));
  const distance = radiusRatio - 1;
  const width = (distance < 0 ? ATMOSPHERE_RIM_PROFILE.innerWidth
    : ATMOSPHERE_RIM_PROFILE.outerWidth) * widthScale;
  // Beyond three widths the contribution rounds to transparent in the 8-bit texture.
  if (Math.abs(distance) > width * 3) return 0;
  const halo = Math.exp(-((distance / width) ** 2));
  const core = Math.exp(-((distance / (ATMOSPHERE_RIM_PROFILE.coreWidth * widthScale)) ** 2));
  const sunlight = Math.pow(Math.max(0, Math.min(1, (sunFacingAmount + 1) / 2)), 1.5);
  const direction = ATMOSPHERE_RIM_PROFILE.shadowSideGain +
    (1 - ATMOSPHERE_RIM_PROFILE.shadowSideGain) * sunlight;
  return (halo * ATMOSPHERE_RIM_PROFILE.haloWeight +
    core * (1 - ATMOSPHERE_RIM_PROFILE.haloWeight)) * direction;
}