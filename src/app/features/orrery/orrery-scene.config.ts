import type { GameSpeed } from '@app/core/models';
import type { OrreryVisualEffectsConfig, PlanetOrreryConfig } from './orrery-scene.types';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';

export const DEFAULT_ORRERY_CAMERA_CONFIG = {
  fov: 33,
  innerRing: {
    cameraAngle: { x: 14, y: 10, z: 21.5 },
    lookAt: { x: 0, y: -4.3, z: 0 },
  },
  outerRing: {
    cameraAngle: { x: 28, y: 30, z: 50 },
    lookAt: { x: 0, y: -10, z: 0 },
  },
  planetZoom: {
    cameraAngle: { x: 14, y: 15, z: 25 },
    lookAt: { x: 0.45, y: 0.5 },
  },
  orthographicViewHeight: 16.3,
} as const;

export const ORRERY_BODY_FADE_MS = STANDARD_MOTION_DURATION_MS / 2;
export const ORRERY_PLANET_CAMERA_DISTANCE_FACTOR = 6.5;

export const ORRERY_PLANET_GEOMETRY_CONFIG = {
  widthSegments: 64,
  heightSegments: 64,
} as const;

export const DEFAULT_ORRERY_GRID_OPTIONS = {
  gridOpacity: 0.14,
  orbitOpacity: 0.12,
  showRadialSpokes: true,
  radialSpokeCount: 12,
  yOffset: -0.035,
} as const;

export const DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS = {
  enabled: true,
  litSideBrightness: 1.0,
  darkSideShadowOpacity: 0.98,
  darkSideShadowTint: '#000000',
  terminatorSoftness: 0.4,
  cityLightsIntensity: 1.0,
} as const;

export const DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG: OrreryVisualEffectsConfig = {
  fps: 60,
  pixelate: {
    enabled: false,
    pixelSize: 3,
  },
  sunGlow: {
    enabled: true,
    color: '',
    size: 3,
    intensity: 1,
    textureSize: 256,
  },
  sunShine: {
    enabled: true,
    color: '',
    size: 15,
    intensity: 0.5,
    textureSize: 512,
  },
  atmosphereGlow: {
    enabled: true,
    thickness: 1,
    intensity: 4,
    textureSize: 1024,
  },
};

export const PLANET_ORBITS: Record<string, PlanetOrreryConfig> = {
  mercury: {
    orreryRadius: 5,
    orbitalPeriod: 0.241,
    initialAngle: Math.PI,
    visualRadius: 0.35,
    hitRadius: 0.9,
  },
  venus: {
    orreryRadius: 8,
    orbitalPeriod: 0.615,
    initialAngle: Math.PI * 1.5,
    visualRadius: 0.6,
    hitRadius: 1.3,
  },
  earth: {
    orreryRadius: 11,
    orbitalPeriod: 1.0,
    initialAngle: 0,
    visualRadius: 0.7,
    hitRadius: 1.4,
  },
  mars: {
    orreryRadius: 15.8,
    orbitalPeriod: 1.881,
    initialAngle: Math.PI / 2,
    visualRadius: 0.55,
    hitRadius: 1.2,
  },
  jupiter: {
    orreryRadius: 22.5,
    orbitalPeriod: 11.862,
    initialAngle: Math.PI * 1.82,
    visualRadius: 1.5,
    hitRadius: 2.25,
  },
  saturn: {
    orreryRadius: 26.5,
    orbitalPeriod: 29.457,
    initialAngle: Math.PI * 1.22,
    visualRadius: 1.25,
    hitRadius: 2.2,
  },
  uranus: {
    orreryRadius: 30.2,
    orbitalPeriod: 84.011,
    initialAngle: Math.PI * 0.72,
    visualRadius: 0.92,
    hitRadius: 1.5,
  },
  neptune: {
    orreryRadius: 33.5,
    orbitalPeriod: 164.79,
    initialAngle: Math.PI * 0.26,
    visualRadius: 0.9,
    hitRadius: 1.5,
  },
  // Kept for future use, but excluded from the active orrery layout.
  pluto: {
    orreryRadius: 36.2,
    orbitalPeriod: 248,
    initialAngle: Math.PI * 1.58,
    visualRadius: 0.24,
    hitRadius: 0.72,
  },
};

export function isVisibleOrreryPlanetId(planetId: string): boolean {
  return planetId !== 'pluto';
}

/**
 * Multiplier converting (1/orbitalPeriod) into radians-per-frame at ~60 fps.
 * Tune post-playtest; has zero gameplay effect.
 */
export const ORBIT_SPEED_FACTOR = 0.0014;

/**
 * Converts Earth-relative axial spin rates into radians per 60 Hz frame.
 * Kept distinct from orbit speed so a one-day spin cannot become one turn per orbit.
 * Earth completes one axial turn in about 26 seconds at 1x game speed.
 */
export const PLANET_AXIS_SPIN_SPEED_FACTOR = 0.004;

/** Visual-only orrery animation rate for each supported game speed. */
export const ORRERY_GAME_SPEED_MULTIPLIERS = {
  1: 1,
  4: 4,
  10: 10,
} as const satisfies Readonly<Record<GameSpeed, number>>;

export const ORRERY_ATMOSPHERE_GLOW_TRANSFORM = {
  /** Canvas atmosphere circle has a 0.8 diameter, so 2.5 aligns it to the sphere. */
  scale: 2.5,
} as const;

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
  asteroidsPerTexture: 40,
  geometryDetail: 1,
  innerRadius: 18,
  outerRadius: 19,
  innerSemiMajorAxisAu: 2.1,
  outerSemiMajorAxisAu: 3.3,
  height: 0.65,
  minSize: 0.075,
  maxSize: 0.19,
  minSpinRate: 0.00008,
  maxSpinRate: 0.00035,
} as const;

export const ORRERY_ORBIT_RING_CONFIG = {
  segments: 160,
  geometryWidth: 0.9,
  lineWidthPx: 2,
  hitTubeRadius: 0.28,
} as const;
