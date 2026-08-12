export interface PlanetFocusViewConfig {
  readonly zoom: number;
}

const DEFAULT_FOCUS_VIEW: PlanetFocusViewConfig = {
  zoom: 1,
};

/**
 * Fine-tune selected planet framing here.
 * Higher zoom values move the camera closer.
 */
export const PLANET_FOCUS_VIEW_CONFIG: Readonly<Record<string, PlanetFocusViewConfig>> = {
  venus: { zoom: 1.5 }, earth: { zoom: 1.5 }, mars: { zoom: 1.5 },
  moon: { zoom: 1.35 }, phobos: { zoom: 1.2 }, deimos: { zoom: 1.2 },
  io: { zoom: 1.5 }, europa: { zoom: 1.5 }, ganymede: { zoom: 1.5 },
  callisto: { zoom: 1.5 }, mimas: { zoom: 1.5 }, enceladus: { zoom: 1.5 },
  tethys: { zoom: 1.5 }, dione: { zoom: 1.5 }, rhea: { zoom: 1.5 },
  titan: { zoom: 1.5 }, iapetus: { zoom: 1.5 }, jupiter: { zoom: 1.5 },
  saturn: { zoom: 1.5 }, uranus: { zoom: 1.5 }, neptune: { zoom: 1.5 },
  pluto: { zoom: 1.15 },
};

export function getPlanetFocusViewConfig(planetId: string): PlanetFocusViewConfig {
  return PLANET_FOCUS_VIEW_CONFIG[planetId] ?? DEFAULT_FOCUS_VIEW;
}
