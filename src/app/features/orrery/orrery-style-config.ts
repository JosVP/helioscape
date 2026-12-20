import {
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
} from './orrery-scene.config';
import type { OrreryBackdropPalette, OrreryShipmentVisualConfig, OrreryVisualEffectsConfig } from './orrery-scene.types';
import type { OrreryViewportInsets } from './orrery-camera-math';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';

export function readOrreryBackdropPalette(styles: CSSStyleDeclaration): OrreryBackdropPalette {
  const readToken = (name: string): string => styles.getPropertyValue(name).trim();
  return {
    grid: readToken('--orrery-grid'),
    orbit: readToken('--orrery-orbit'),
    orbitHover: readToken('--orrery-orbit-hover'),
  };
}

export function readColonizationSurfacePalette(styles: CSSStyleDeclaration,
  pixelRatio: number): ColonizationSurfacePalette {
  const readToken = (name: string): string => styles.getPropertyValue(name).trim();
  return {
    urban: readToken('--colonization-surface-urban'),
    fields: readToken('--colonization-surface-fields'),
    infrastructure: readToken('--colonization-surface-infrastructure'),
    transport: readToken('--colonization-surface-transport'),
    protectedEdge: readToken('--colonization-surface-protected-edge'),
    lights: readToken('--colonization-surface-lights'),
    candidateContour: readToken('--colonization-surface-candidate'),
    selectedContour: readToken('--colonization-surface-selected'),
    boundaryWidthPixels: readPositiveNumber(styles, '--colonization-region-border-width', 1.5) * pixelRatio,
  };
}

export function readOrreryShipmentVisualConfig(styles: CSSStyleDeclaration): OrreryShipmentVisualConfig {
  const readToken = (name: string): string => styles.getPropertyValue(name).trim();
  return {
    dotSizePx: readPositiveNumber(styles, '--orrery-shipment-dot-size', 7),
    trailOpacity: readClampedNumber(styles, '--orrery-shipment-trail-opacity', 0.65),
    trailLength: readClampedNumber(styles, '--orrery-shipment-trail-length', 0.12),
    colors: {
      ship: readToken('--orrery-shipment-ship'),
      ice: readToken('--orrery-shipment-ice'),
      materials: readToken('--orrery-shipment-materials'),
      cargo: readToken('--orrery-shipment-cargo'),
    },
  };
}

export function readOrreryVisualEffectsConfig(styles: CSSStyleDeclaration): OrreryVisualEffectsConfig {
  const readToken = (name: string): string => styles.getPropertyValue(name).trim();
  const sunGlowColor = readToken('--orrery-sun-glow') || readToken('--color-accent-glow');

  return {
    fps: resolveOrreryFpsCap(DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.fps),
    pixelate: {
      ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.pixelate,
      pixelSize: Math.max(1, Math.floor(DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.pixelate.pixelSize)),
    },
    sunGlow: {
      ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunGlow,
      color: sunGlowColor,
    },
    sunShine: {
      ...DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.sunShine,
      color: sunGlowColor,
    },
    atmosphereGlow: DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG.atmosphereGlow,
  };
}

export function readOrreryViewportInsets(styles: CSSStyleDeclaration): OrreryViewportInsets {
  const readPixels = (name: string): number => parseFloat(styles.getPropertyValue(name)) || 0;
  return {
    top: readPixels('--hud-height'),
    right: 0,
    bottom: readPixels('--resources-bar-height'),
    left: readPixels('--planet-menu-width'),
  };
}

function resolveOrreryFpsCap(fps: number | null): number | null {
  return fps === null ? null : Math.max(1, Math.floor(fps));
}

function readPositiveNumber(styles: CSSStyleDeclaration, name: string, fallback: number): number {
  const value = parseFloat(styles.getPropertyValue(name));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function readClampedNumber(styles: CSSStyleDeclaration,
  name: string, fallback: number, min = 0, max = 1): number {
  const value = parseFloat(styles.getPropertyValue(name));
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
