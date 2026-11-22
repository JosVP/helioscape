export interface MercuryCanvasPalette {
  readonly accent: string;
  readonly accentGlow: string;
}

export function readMercuryCanvasPalette(styles: CSSStyleDeclaration): MercuryCanvasPalette {
  // Unstyled hosts still need a valid canvas colour, not an empty CSS value.
  const accent = styles.getPropertyValue('--color-accent').trim() || 'CanvasText';
  return {
    accent,
    accentGlow: styles.getPropertyValue('--color-accent-glow').trim() || accent,
  };
}