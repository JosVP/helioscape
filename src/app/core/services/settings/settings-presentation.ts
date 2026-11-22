import type { SettingsValues } from '@app/core/models/settings.model';

/** Applies settings represented by global CSS hooks. */
export function applySettingsPresentation(settings: SettingsValues): void {
  const root = document.documentElement;
  root.style.setProperty('--ui-scale', settings.uiScale.toString());
  root.style.setProperty('--text-size-multiplier', settings.textSizeMultiplier.toString());
  document.body.style.setProperty('zoom', settings.uiScale.toString());
  root.classList.toggle('reduced-motion', settings.reducedMotion);
  root.classList.toggle('colorblind', settings.colorblindMode);
  root.classList.toggle('high-contrast', settings.highContrast);
}
