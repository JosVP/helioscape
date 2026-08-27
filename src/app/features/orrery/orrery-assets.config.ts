export const ORRERY_ASSET_PATHS = {
  sunTexture: '/assets/ai/svg/planets/textures/sun-texture.svg',
} as const;

export const ORRERY_ASTEROID_TEXTURE_PATHS = [
  '/assets/ai/svg/orrery/asteroids/asteroid-1.svg',
  '/assets/ai/svg/orrery/asteroids/asteroid-2.svg',
  '/assets/ai/svg/orrery/asteroids/asteroid-3.svg',
  '/assets/ai/svg/orrery/asteroids/asteroid-4.svg',
  '/assets/ai/svg/orrery/asteroids/asteroid-5.svg',
] as const;

export const ORRERY_ASTEROID_BELT_CONFIG = {
  asteroidsPerTexture: 80,
  geometryDetail: 1,
  innerRadius: 18,
  outerRadius: 19,
  innerSemiMajorAxisAu: 2.1,
  outerSemiMajorAxisAu: 3.3,
  height: 0.65,
  minSize: 0.06,
  maxSize: 0.152,
  minSpinRate: 0.00008,
  maxSpinRate: 0.00035,
} as const;

export const ORRERY_ORBIT_RING_CONFIG = {
  segments: 160,
  geometryWidth: 0.9,
  lineWidthPx: 2,
  hitTubeRadius: 0.28,
} as const;
