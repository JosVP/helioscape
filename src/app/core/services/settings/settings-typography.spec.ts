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
  it('scales every shared size and its aliases on the root', () => {
    const block = tokens.match(/:root\s*\{\s*--text-xs:([^}]+)\}/)?.[0];
    expect(block).toBeDefined();
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl', '2xl']) {
      expect(block).toMatch(new RegExp(`--text-${size}: calc\\(\\d+px \\* var\\(--typography-scale, var\\(--text-size-multiplier, 1\\)\\)\\);`));
      expect(block).toContain(`--font-size-${size}: var(--text-${size});`);
    }
  });

  it('inherits the shared text scale and uses the dossier palette in Colonization', () => {
    expect(tokens).not.toContain('app-colonization-panel');
    expect(colony).toContain('font-size: var(--text-md);');
    expect(colony).toContain('font-size: var(--text-xs);');
    expect(tokens).toContain('--colonization-label: var(--color-hud-teal);');
    expect(tokens).toContain('--colonization-glass-soft: var(--color-bg-elevated);');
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

  it('keeps primary action and accent text readable on the new surfaces', () => {
    for (const background of ['--color-action', '--color-action-hover']) {
      expect(contrast('--color-bg-base', background)).toBeGreaterThanOrEqual(4.5);
    }
    for (const background of ['--color-bg-base', '--color-bg-surface', '--color-bg-elevated', '--color-surface-3', '--color-surface-4']) {
      expect(contrast('--color-accent', background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['earth', 'mercury', 'mars', 'venus', 'moon', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'])
  ('keeps the %s planet accent readable on the dossier surface', (planet) => {
    expect(contrast(`--color-${planet}`, '--color-bg-elevated')).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['ore', 'metals', 'volatiles'])
  ('keeps the %s resource identifiable on the navy HUD and raised cards', (resource) => {
    for (const background of ['--color-bg-surface', '--color-bg-elevated', '--color-surface-4']) {
      expect(contrast(`--color-resource-${resource}`, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('uses the dedicated dark and gold chrome for both orrery bars and resource dividers', () => {
    const hud = read('src/app/features/hud/hud.component.scss');
    const resources = read('src/app/shared/components/resource-bar/resource-bar.component.scss');
    for (const style of [hud, resources]) {
      expect(style).toContain('background: var(--color-orrery-chrome-fill)');
      expect(style).toContain('background: var(--color-orrery-chrome-border)');
    }
    expect(resources).toMatch(/\.resource-bar__material \+ \.resource-bar__material\s*\{\s*border-left: 1px solid var\(--color-orrery-divider\)/);
    expect(contrast('--color-orrery-chrome-border', '--color-orrery-chrome-fill')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the speed dropdown native inside its outlined hexagonal chrome', () => {
    const style = read('src/app/features/hud/time-controls/time-controls.component.scss');
    const template = read('src/app/features/hud/time-controls/time-controls.component.html');
    expect(template).toMatch(/<select[^>]*aria-label="Game speed"/);
    expect(style).toMatch(/\.time-controls\s*\{[^}]*clip-path:\s*polygon\(/);
    expect(style).toMatch(/\.time-controls::before\s*\{[^}]*background: var\(--color-orrery-chrome-fill\)/);
    expect(style).toContain('.time-controls:focus-within');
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