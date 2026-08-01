export interface PlanetFocusViewConfig {
  readonly zoom: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

const DEFAULT_FOCUS_VIEW: PlanetFocusViewConfig = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

/**
 * Fine-tune selected planet framing here.
 * Higher zoom values move the camera closer.
 * Offsets are visible viewport fractions; positive values move the planet right/up.
 */
export const PLANET_FOCUS_VIEW_CONFIG: Readonly<Record<string, PlanetFocusViewConfig>> = {
  venus: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  earth: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  mars: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
};

export function getPlanetFocusViewConfig(planetId: string): PlanetFocusViewConfig {
  return PLANET_FOCUS_VIEW_CONFIG[planetId] ?? DEFAULT_FOCUS_VIEW;
}
