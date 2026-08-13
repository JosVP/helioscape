import {
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
} from './orrery-scene.config';
import type { OrreryBackdropPalette, OrreryVisualEffectsConfig } from './orrery-scene.types';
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

export function readColonizationSurfacePalette(styles: CSSStyleDeclaration): ColonizationSurfacePalette {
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
