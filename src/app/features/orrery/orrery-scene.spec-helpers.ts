import type { PlanetData } from '@app/core/models';

export function makePlanetData(withTexture = false): PlanetData {
  return {
    id: 'earth', displayName: 'Earth', unlock: { type: 'start_unlocked' },
    initialState: {
      atmospherePressure: 1, temperatureCelsius: 15, terraformingPhase: 0,
      axisSpinSpeed: 1, axisRotationDirection: 'prograde', cloudOpacity: 1,
      cloudRotationSpeed: 0.002, atmosphereColor: '#4488ff', atmosphereDensity: 0.35,
    },
    visual: {
      baseColor: '#3a7ab8',
      layerTextures: withTexture ? {
        surface: '/assets/ai/svg/planets/textures/earth-surface-texture.svg',
        cloud: '/assets/ai/svg/planets/textures/earth-cloud-texture.svg',
        cityLights: '/assets/ai/svg/planets/textures/earth-city-lights-texture.svg',
      } : {},
      atmosphereGlow: { enabled: true, intensity: 0.85 }, waterSpotUvs: [], greenSpotUvs: [],
    },
    phases: [],
  };
}