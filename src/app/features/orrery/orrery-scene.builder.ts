/**
 * Backwards-compatible facade for orrery scene builders.
 *
 * New code should prefer the focused modules re-exported here.
 */

export {
  DEFAULT_ORRERY_DAY_NIGHT_LIGHTING_OPTIONS,
  DEFAULT_ORRERY_GRID_OPTIONS,
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
  ORBIT_SPEED_FACTOR,
  ORRERY_PLANET_GEOMETRY_CONFIG,
  PLANET_ORBITS,
} from './orrery-scene.config';

export type {
  OrreryAtmosphereGlowConfig,
  OrreryAtmosphereGlowObject,
  OrreryAtmosphereMaterial,
  OrreryAtmosphereUniforms,
  OrreryBackdropPalette,
  OrreryDayNightLightingOptions,
  OrreryGridOptions,
  OrreryLayerMaterial,
  OrreryLayerUniforms,
  OrreryOrbitMaterial,
  OrreryOrbitStyleOptions,
  OrreryOrbitUniforms,
  OrreryPlanetLayerObject,
  OrreryPlanetMaterial,
  OrreryPlanetUniforms,
  OrreryPixelateConfig,
  OrrerySunGlowConfig,
  OrrerySunGlowObjects,
  OrrerySunShineConfig,
  OrrerySunShineObjects,
  OrreryVisualEffectsConfig,
  PlanetObjects,
  PlanetOrreryConfig,
  SunObjects,
} from './orrery-scene.types';

export { buildAtmosphereGlow } from './orrery-atmosphere.builder';
export { disposeScene } from './orrery-disposal';
export { createPlanetDayNightMaterial, createPlanetLayerMaterial } from './orrery-planet-materials';
export { buildPlanetObjects } from './orrery-planet-objects.builder';
export {
  buildEclipticGrid,
  createCamera,
  createLights,
  createRenderer,
  updateCameraAspect,
} from './orrery-scene-core';
export { buildSun, buildSunGlow, buildSunShine } from './orrery-sun.builder';
export { loadOrrerySvgTexture } from './orrery-textures';
