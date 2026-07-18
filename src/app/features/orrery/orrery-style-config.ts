import {
  DEFAULT_ORRERY_VISUAL_EFFECTS_CONFIG,
} from './orrery-scene.config';
import type { OrreryBackdropPalette, OrreryVisualEffectsConfig } from './orrery-scene.types';

export function readOrreryBackdropPalette(styles: CSSStyleDeclaration): OrreryBackdropPalette {
  const readToken = (name: string): string => styles.getPropertyValue(name).trim();
  return {
    grid: readToken('--orrery-grid'),
    orbit: readToken('--orrery-orbit'),
    orbitHover: readToken('--orrery-orbit-hover'),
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

function resolveOrreryFpsCap(fps: number | null): number | null {
  return fps === null ? null : Math.max(1, Math.floor(fps));
}
