import { describe, expect, it } from 'vitest';

interface FileReader {
  readFileSync(path: string, encoding: 'utf8'): string;
}
// Runtime-only Node import keeps test-specific types out of the browser project.
const fileModule = 'node:fs';
const { readFileSync } = await import(fileModule) as FileReader;
const read = (path: string): string => readFileSync(path, 'utf8');
const tokens = read('src/styles/tokens.scss');
const colony = read('src/app/features/planet-panel/colonization/_colonization-hud.scss');
const confirm = read('src/app/shared/components/confirm-dialog/confirm-dialog.component.scss');

function color(token: string): number[] {
  const hex = tokens.match(new RegExp(`${token}: #([\\da-f]{6});`, 'i'))?.[1];
  if (!hex) throw new Error(`Expected a concrete color for ${token}`);
  return [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
}

function luminance(rgb: number[]): number {
  const linear = rgb.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return linear.reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
}

function contrast(foreground: string, background: string): number {
  const values = [luminance(color(foreground)), luminance(color(background))].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe('shared typography and scoped style contracts', () => {
  it('scales every shared size and its aliases at both root and colony host', () => {
    const block = tokens.match(/:root,\s*app-colonization-panel\s*\{([^}]+)\}/)?.[1];
    expect(block).toBeDefined();
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl', '2xl']) {
      expect(block).toMatch(new RegExp(`--text-${size}: calc\\(\\d+px \\* var\\(--typography-scale, var\\(--text-size-multiplier, 1\\)\\)\\);`));
      expect(block).toContain(`--font-size-${size}: var(--text-${size});`);
    }
  });

  it('leaves colony base sizes unscaled before its existing host multiplier', () => {
    expect(tokens).toMatch(/app-colonization-panel\s*\{\s*--typography-scale: 1;/);
    expect(tokens).toMatch(/app-colonization-panel\s*\{[^}]*--text-md: 11px;/);
    expect(colony).toContain('calc(var(--text-md) * var(--colonization-text-scale, 1))');
    expect(read('src/app/features/planet-panel/colonization/colonization-panel.component.ts'))
      .toContain("'[style.--colonization-text-scale]': 'settings.textSizeMultiplier()'");
  });

  it.each(['--color-text-secondary', '--color-text-muted', '--color-bad'])
  ('keeps functional %s text at WCAG AA on shared dark surfaces', (token) => {
    for (const background of ['--color-bg-base', '--color-bg-surface', '--color-bg-elevated', '--color-surface-3', '--color-surface-4']) {
      expect(contrast(token, background)).toBeGreaterThanOrEqual(4.5);
    }
    expect(tokens).not.toContain('--color-text-muted: var(--color-text-disabled)');
  });

  it('keeps destructive button text readable and separate from warning text', () => {
    expect(contrast('--color-danger-button-text', '--color-danger-button-bg')).toBeGreaterThanOrEqual(4.5);
    expect(confirm).toContain('color: var(--color-bad)');
    expect(confirm).toContain('background: var(--color-danger-button-bg)');
    expect(confirm).toContain('color: var(--color-danger-button-text)');
  });

  it('reserves disabled text for disabled controls, not functional instructions', () => {
    for (const path of [
      'src/app/features/settings/_settings-form.scss',
      'src/app/features/title-screen/save-slot-panel/_save-slot-panel-shell.scss',
      'src/app/features/planet-panel/overview/overview.component.scss',
      'src/app/features/planet-panel/_planet-panel-content.scss',
    ]) expect(read(path)).not.toContain('color: var(--color-text-disabled)');
  });

  it('keeps the shell tint pointer-transparent and narrow dossier labels in normal flow', () => {
    expect(read('src/app/features/game-shell/game-shell.component.scss'))
      .toMatch(/&::after\s*\{[^}]*pointer-events: none;/);
    expect(read('src/app/features/planet-panel/_planet-panel-content.scss'))
      .toMatch(/@media \(max-width: 1100px\)[\s\S]*position: static;/);
  });

  it('places required events above research but below culture and pause/confirm stacks', () => {
    const phaseLayer = Number(tokens.match(/--z-phase-event: (\d+);/)?.[1]);
    const layers = (path: string): number[] => [...read(path).matchAll(/z-index: (\d+);/g)].map((match) => Number(match[1]));
    expect(phaseLayer).toBeGreaterThan(Math.max(...layers('src/app/features/research-hub/research-hub.component.scss')));
    expect(phaseLayer).toBeLessThan(Math.max(...layers('src/app/features/culture-events/culture-event-card/_culture-card-shell.scss')));
    expect(phaseLayer).toBeLessThan(Math.max(...layers('src/app/features/pause-menu/pause-menu.component.scss')));
    expect(read('src/app/features/terraforming-phase-event/terraforming-phase-event.component.scss')).toContain('z-index: var(--z-phase-event)');
  });

  it('defines focus outlines and consumes the complete panel transition only once', () => {
    expect(tokens).toMatch(/--focus-ring: \d+px solid var\(--color-accent\);/);
    const shell = read('src/app/features/planet-panel/_planet-panel-shell.scss');
    expect(shell).toContain('transition: var(--transition-panel);');
    expect(shell).not.toContain('transition: transform var(--transition-panel)');
    expect(confirm).toContain('outline: var(--focus-ring)');
  });
});