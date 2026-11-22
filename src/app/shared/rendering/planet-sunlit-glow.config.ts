export interface PlanetSunlitGlowConfig {
  readonly intensity: number;
  readonly width: number;
  readonly colorWhitening: number;
}

/** Additional glow INSIDE the sunlit edge. Does not change the existing atmosphere halo.
 * Edit these values and reload the game to compare; no save/state changes are needed.
 */
export const PLANET_SUNLIT_GLOW: PlanetSunlitGlowConfig = {
  // Main control: 0 = off, 0.2 = subtle, 0.45 = default, 1 = strong. Higher values can saturate.
  intensity: 0.4,
  // Inward spread as a fraction of apparent radius: 0.06 = narrow, 0.12 = default, 0.2 = broad.
  width: 0.2,
  // 0 = authored atmosphere colour, 1 = white. Keep low for the earlier coloured-glow look.
  colorWhitening: 0.1,
};