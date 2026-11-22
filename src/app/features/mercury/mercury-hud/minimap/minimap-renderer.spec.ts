import { describe, expect, it, vi } from 'vitest';
import type { MercuryMapData } from '@app/core/models';
import type { MercuryCanvasPalette } from '../../mercury-canvas-style-config';
import { drawMercuryMinimap } from './minimap-renderer';

interface PaintRecord {
  readonly color: string;
  readonly alpha: number;
}

const palette: MercuryCanvasPalette = { accent: 'rebeccapurple', accentGlow: 'chartreuse' };
const map: MercuryMapData = {
  gridCols: 3,
  gridRows: 3,
  terrainRules: [],
  craterOverrides: [],
  slots: [],
  miningLocations: [],
  startingZones: ['west', 'east'].map((id, index) => ({
    id,
    displayName: id,
    tagline: '',
    description: '',
    seedArea: { colMin: index, colMax: index + 1, rowMin: 0, rowMax: 1 },
    seedSlots: [],
  })),
};

function createContext() {
  const fills: PaintRecord[] = [];
  const strokes: PaintRecord[] = [];
  const borderAlphas: number[] = [];
  const savedAlphas: number[] = [];
  const raw = {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    createImageData: vi.fn((width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    })),
    putImageData: vi.fn(),
    save: vi.fn(() => savedAlphas.push(raw.globalAlpha)),
    restore: vi.fn(() => { raw.globalAlpha = savedAlphas.pop() ?? 1; }),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(() => fills.push({ color: raw.fillStyle, alpha: raw.globalAlpha })),
    stroke: vi.fn(() => strokes.push({ color: raw.strokeStyle, alpha: raw.globalAlpha })),
    strokeRect: vi.fn(() => borderAlphas.push(raw.globalAlpha)),
  };
  return { ctx: raw as unknown as CanvasRenderingContext2D, fills, strokes, borderAlphas };
}

describe('Mercury minimap zone accents', () => {
  it.each(['west', null])('uses the supplied glow with hovered zone %s', (hoveredZoneId) => {
    const { ctx, fills, strokes, borderAlphas } = createContext();
    const canvas = document.createElement('canvas');
    canvas.width = 12;
    canvas.height = 6;

    drawMercuryMinimap({
      ctx,
      canvas,
      palette,
      map,
      buildings: [],
      highlightZones: true,
      hoveredZoneId,
      viewport: null,
    });

    expect(strokes).toEqual([
      { color: palette.accentGlow, alpha: hoveredZoneId ? 1 : 0.7 },
      { color: palette.accentGlow, alpha: 0.7 },
    ]);
    expect(fills).toEqual(hoveredZoneId ? [{ color: palette.accentGlow, alpha: 0.22 }] : []);
    expect(borderAlphas).toEqual([1]);
    expect(ctx.globalAlpha).toBe(1);
    expect(ctx.save).toHaveBeenCalledTimes(hoveredZoneId ? 3 : 2);
    expect(ctx.restore).toHaveBeenCalledTimes(hoveredZoneId ? 3 : 2);
  });
});