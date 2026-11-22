import { describe, expect, it } from 'vitest';
import { readMercuryCanvasPalette } from './mercury-canvas-style-config';

describe('readMercuryCanvasPalette', () => {
  it('reads and trims the canonical accent tokens', () => {
    const styles = document.createElement('div').style;
    styles.setProperty('--color-accent', '  rebeccapurple  ');
    styles.setProperty('--color-accent-glow', '  chartreuse  ');

    expect(readMercuryCanvasPalette(styles)).toEqual({
      accent: 'rebeccapurple',
      accentGlow: 'chartreuse',
    });
  });

  it('captures values instead of retaining a live CSS declaration', () => {
    const styles = document.createElement('div').style;
    styles.setProperty('--color-accent', 'rebeccapurple');
    styles.setProperty('--color-accent-glow', 'chartreuse');
    const palette = readMercuryCanvasPalette(styles);

    styles.setProperty('--color-accent', 'white');
    styles.setProperty('--color-accent-glow', 'cyan');

    expect(palette).toEqual({ accent: 'rebeccapurple', accentGlow: 'chartreuse' });
    expect(readMercuryCanvasPalette(styles)).toEqual({ accent: 'white', accentGlow: 'cyan' });
  });

  it('uses the accent when an unstyled host omits the glow token', () => {
    const styles = document.createElement('div').style;
    styles.setProperty('--color-accent', 'rebeccapurple');

    expect(readMercuryCanvasPalette(styles)).toEqual({
      accent: 'rebeccapurple',
      accentGlow: 'rebeccapurple',
    });
  });

  it('never sends empty colour strings to an unstyled canvas', () => {
    const palette = readMercuryCanvasPalette(document.createElement('div').style);

    expect(palette).toEqual({ accent: 'CanvasText', accentGlow: 'CanvasText' });
  });
});