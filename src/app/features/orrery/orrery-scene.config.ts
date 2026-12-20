import type { GameSpeed } from '@app/core/models';
import { GAME_YEAR_DURATION_MS } from '@app/core/config/game-loop.config';
import {
  ORRERY_SHIPMENT_ORBIT_DEFINITIONS, ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR,
  ORRERY_VISUAL_ORBIT_SPEED_MULTIPLIER,
} from '@app/core/systems/orrery-shipment-scheduling.config';
import type { OrreryVisualEffectsConfig, PlanetOrreryConfig } from './orrery-scene.types';
import { STANDARD_MOTION_DURATION_MS } from '@app/shared/config/motion.config';
export { ORRERY_ASSET_PATHS, ORRERY_ASTEROID_BELT_CONFIG, ORRERY_ASTEROID_TEXTURE_PATHS,
  ORRERY_ORBIT_RING_CONFIG } from './orrery-assets.config';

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
    lookAt: { x: 0.4, y: 0.5 },
  },
  orthographicViewHeight: 16.3,
} as const;

export const ORRERY_BODY_FADE_MS = STANDARD_MOTION_DURATION_MS / 2;
export const ORRERY_PLANET_CAMERA_DISTANCE_FACTOR = 6.5;

export const ORRERY_PLANET_GEOMETRY_CONFIG = {
  widthSegments: 64,
  heightSegments: 64,
} as const;

/** Base Sun radius before visual scaling, useful when rebalancing all Sun-relative values together. */
export const ORRERY_SUN_BASE_RADIUS = 1;
/** Multiplies the base Sun radius to get the final rendered Sun size. */
export const ORRERY_SUN_SIZE_MULTIPLIER = 2;
/** Shared visual radius for the central Sun mesh and Sun-relative effects. */
export const ORRERY_SUN_RADIUS = ORRERY_SUN_BASE_RADIUS * ORRERY_SUN_SIZE_MULTIPLIER;
/** Dyson-panel arrival radius as a multiple of Sun radius. */
export const ORRERY_DYSON_PANEL_ARRIVAL_RADIUS_MULTIPLIER = 1.2;
/** Keeps incoming Dyson panels visibly clear of the Sun surface before they fade. */
export const ORRERY_DYSON_PANEL_ARRIVAL_RADIUS = ORRERY_SUN_RADIUS *
  ORRERY_DYSON_PANEL_ARRIVAL_RADIUS_MULTIPLIER;

const ORRERY_DYSON_SWARM_RADIUS_MULTIPLIER = 1.4;
const ORRERY_DYSON_SWARM_BULGE_MULTIPLIER = 0.55;
const ORRERY_DYSON_SWARM_PROTECTED_BAND_MULTIPLIER = 0.625;
const ORRERY_DYSON_SWARM_RING_SPACING_MULTIPLIER = 0.0085;

const ORRERY_SUN_GLOW_SIZE_MULTIPLIER = 2.5;
const ORRERY_SUN_SHINE_SIZE_MULTIPLIER = 12.5;

/** Visual-only Dyson swarm. The empty centre band keeps the ecliptic clear for inner planets. */
export const ORRERY_DYSON_SWARM_CONFIG = {
  /** Set to `0.5` for sub-pixel panels or `1` for more pronounced panels. */
  dotSizePx: 0.5,
  /** Visual density: each coverage percent renders this many point panels. */
  dotsPerCoveragePercent: 500,
  maxCoveragePercent: 100,
  /** A completed coverage-percent segment fills one matching north/south ring pair. */
  dotsPerRingPair: 500,
  ringPairCount: 100,
  /** Half-height of the ecliptic gap, kept empty so planets receive sunlight. */
  protectedBandHalfHeight: ORRERY_SUN_RADIUS * ORRERY_DYSON_SWARM_PROTECTED_BAND_MULTIPLIER,
  /** Maximum vertical extent is protectedBandHalfHeight + ringSpacing * (ringPairCount - 1). */
  ringSpacing: ORRERY_SUN_RADIUS * ORRERY_DYSON_SWARM_RING_SPACING_MULTIPLIER,
  /** Ring radius at the inner ecliptic edge and at the curved outer edge. */
  orbitRadius: ORRERY_SUN_RADIUS * ORRERY_DYSON_SWARM_RADIUS_MULTIPLIER,
  /** Radial expansion at each hemisphere's midpoint; makes the profile toroidal rather than cylindrical. */
  radialBulge: ORRERY_SUN_RADIUS * ORRERY_DYSON_SWARM_BULGE_MULTIPLIER,
  ringAngularOffset: Math.PI / 500,
  rotationRadiansPerMs: 0.000015,
  /** Sun-facing panel side rendered when viewed from outside the swarm. */
  color: '#ffd35a',
  /** Panel backside tint for the camera-facing hemisphere (anthracite). */
  backColor: '#1f1f55',
  opacity: 0.9,
} as const;

export const DEFAULT_ORRERY_GRID_OPTIONS = {
  gridOpacity: 0.14,
  orbitOpacity: 0.12,
  showRadialSpokes: true,
  radialSpokeCount: 12,
  yOffset: -0.035,
} as const;

export { DEFAULT_PLANET_SURFACE_LIGHTING as DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS }
  from '@app/shared/rendering/planet-surface-lighting.config';

export const DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG: OrreryVisualEffectsConfig = {
  fps: 60,
  pixelate: {
    enabled: false,
    pixelSize: 3,
  },
  sunGlow: {
    enabled: true,
    color: '',
    size: ORRERY_SUN_RADIUS * ORRERY_SUN_GLOW_SIZE_MULTIPLIER,
    intensity: 1,
    textureSize: 256,
  },
  sunShine: {
    enabled: true,
    color: '',
    size: ORRERY_SUN_RADIUS * ORRERY_SUN_SHINE_SIZE_MULTIPLIER,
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

const orbitSpeedMultiplier = ORRERY_VISUAL_ORBIT_SPEED_MULTIPLIER;

export const PLANET_ORBITS: Record<string, PlanetOrreryConfig> = {
  mercury: {
    orreryRadius: 5,
    orbitalRadiusAu: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.mercury.orbitalRadiusAu,
    orbitalPeriod: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.mercury.orbitalPeriodYears,
    initialAngle: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.mercury.initialAngleRadians,
    visualRadius: 0.35,
    hitRadius: 0.9,
  },
  venus: {
    orreryRadius: 8,
    orbitalRadiusAu: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.venus.orbitalRadiusAu,
    orbitalPeriod: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.venus.orbitalPeriodYears,
    initialAngle: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.venus.initialAngleRadians,
    visualRadius: 0.6,
    hitRadius: 1.3,
  },
  earth: {
    orreryRadius: 11,
    orbitalRadiusAu: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.earth.orbitalRadiusAu,
    orbitalPeriod: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.earth.orbitalPeriodYears,
    initialAngle: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.earth.initialAngleRadians,
    visualRadius: 0.7,
    hitRadius: 1.4,
  },
  mars: {
    orreryRadius: 15.8,
    orbitalRadiusAu: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.mars.orbitalRadiusAu,
    orbitalPeriod: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.mars.orbitalPeriodYears,
    initialAngle: ORRERY_SHIPMENT_ORBIT_DEFINITIONS.mars.initialAngleRadians,
    visualRadius: 0.55,
    hitRadius: 1.2,
  },
  jupiter: {
    orreryRadius: 22.5,
    orbitalRadiusAu: 5.2,
    orbitalPeriod: 11.862 / orbitSpeedMultiplier,
    initialAngle: Math.PI * 1.82,
    visualRadius: 1.5,
    hitRadius: 2.25,
  },
  saturn: {
    orreryRadius: 26.5,
    orbitalRadiusAu: 9.54,
    orbitalPeriod: 29.457 / orbitSpeedMultiplier,
    initialAngle: Math.PI * 1.22,
    visualRadius: 1.25,
    hitRadius: 2.2,
  },
  uranus: {
    orreryRadius: 30.2,
    orbitalRadiusAu: 19.19,
    orbitalPeriod: 84.011 / orbitSpeedMultiplier,
    initialAngle: Math.PI * 0.72,
    visualRadius: 0.92,
    hitRadius: 1.5,
  },
  neptune: {
    orreryRadius: 33.5,
    orbitalRadiusAu: 30.06,
    orbitalPeriod: 164.79 / orbitSpeedMultiplier,
    initialAngle: Math.PI * 0.26,
    visualRadius: 0.9,
    hitRadius: 1.5,
  },
  // Kept for future use, but excluded from the active orrery layout.
  pluto: {
    orreryRadius: 36.2,
    orbitalRadiusAu: 39.48,
    orbitalPeriod: 248 / orbitSpeedMultiplier,
    initialAngle: Math.PI * 1.58,
    visualRadius: 0.24,
    hitRadius: 0.72,
  },
};

export { ORRERY_SHIPMENT_ORBIT_DEFINITIONS };

export function isVisibleOrreryPlanetId(planetId: string): boolean {
  return planetId !== 'pluto';
}

/**
 * Multiplier converting (1/orbitalPeriod) into radians-per-frame at ~60 fps.
 * Tune post-playtest; has zero gameplay effect.
 */
export const ORBIT_SPEED_FACTOR = ORRERY_VISUAL_ORBIT_RADIANS_PER_GAME_YEAR /
  (GAME_YEAR_DURATION_MS / (1000 / 60));

/**
 * Converts Earth-relative axial spin rates into radians per 60 Hz frame.
 * Kept distinct from orbit speed so a one-day spin cannot become one turn per orbit.
 * Earth completes one axial turn in about 26 seconds at 1x game speed.
 */
export const PLANET_AXIS_SPIN_SPEED_FACTOR = 0.004;

export const ORRERY_GAME_SPEED_MULTIPLIERS = {
  1: 1,
  4: 4,
  10: 10,
  25: 25,
} as const satisfies Readonly<Record<GameSpeed, number>>;

export const ORRERY_ATMOSPHERE_GLOW_TRANSFORM = {
  /** Rim texture circle has a 0.8 diameter, so 2.5 aligns it to the sphere. */
  scale: 2.5,
} as const;

