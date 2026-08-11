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
  moon: { zoom: 1.35, offsetX: -0.05, offsetY: 0 },
  phobos: { zoom: 1.2, offsetX: -0.05, offsetY: 0 },
  deimos: { zoom: 1.2, offsetX: -0.05, offsetY: 0 },
  io: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  europa: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  ganymede: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  callisto: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  mimas: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  enceladus: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  tethys: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  dione: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  rhea: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  titan: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  iapetus: { zoom: 1.5, offsetX: -0.05, offsetY: 0 },
  jupiter: { zoom: 1.15, offsetX: -0.05, offsetY: 0 },
  saturn: { zoom: 0.8, offsetX: -0.05, offsetY: 0 },
  uranus: { zoom: 1.25, offsetX: -0.05, offsetY: 0 },
  neptune: { zoom: 1.25, offsetX: -0.05, offsetY: 0 },
  pluto: { zoom: 1.15, offsetX: -0.05, offsetY: 0 },
};

export function getPlanetFocusViewConfig(planetId: string): PlanetFocusViewConfig {
  return PLANET_FOCUS_VIEW_CONFIG[planetId] ?? DEFAULT_FOCUS_VIEW;
}
