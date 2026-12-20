import { describe, expect, it, vi } from 'vitest';
import type { PlacedBuilding } from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { MercuryCanvasPalette } from '../mercury-canvas-style-config';
import { drawConveyors } from './mercury-grid-draw-effects';
import { drawPlacedBuildings } from './mercury-grid-draw-tiles';

interface PaintRecord {
  readonly color: string;
  readonly alpha: number;
}

const palette: MercuryCanvasPalette = { accent: 'rebeccapurple', accentGlow: 'chartreuse' };
const building: PlacedBuilding = {
  id: 'test-building',
  buildingId: 'refinery',
  col: 3,
  row: 3,
  paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
  status: 'building',
  buildProgressYears: 1,
  totalBuildYears: 2,
};
const data = {
  getMercuryBuilding: () => ({ energyDrawGw: 2 }),
} as unknown as DataService;

function createContext() {
  const fills: PaintRecord[] = [];
  const strokes: PaintRecord[] = [];
  const savedAlphas: number[] = [];
  const raw = {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 0.63,
    lineWidth: 1,
    save: vi.fn(() => savedAlphas.push(raw.globalAlpha)),
    restore: vi.fn(() => { raw.globalAlpha = savedAlphas.pop() ?? 1; }),
    fillRect: vi.fn(() => fills.push({ color: raw.fillStyle, alpha: raw.globalAlpha })),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(() => strokes.push({ color: raw.strokeStyle, alpha: raw.globalAlpha })),
  };
  return { ctx: raw as unknown as CanvasRenderingContext2D, fills, strokes };
}

describe('Mercury grid accent palette', () => {
  it.each([false, true])('uses supplied construction colours with reduced motion %s', (reducedMotion) => {
    const { ctx, fills } = createContext();

    drawPlacedBuildings(ctx, data, new Map(), [building], 320, 0, reducedMotion, palette);

    expect(fills).toContainEqual({ color: palette.accent, alpha: 0.9 });
    expect(fills).toContainEqual({ color: palette.accentGlow, alpha: 0.8 });
    expect(fills.filter(({ color }) => color === palette.accentGlow)).toHaveLength(reducedMotion ? 1 : 2);
    expect(ctx.globalAlpha).toBe(0.63);
    expect(ctx.save).toHaveBeenCalledTimes(2);
    expect(ctx.restore).toHaveBeenCalledTimes(2);
  });

  it('uses the supplied glow for conveyor strokes without leaking opacity', () => {
    const { ctx, strokes } = createContext();

    drawConveyors(ctx, data, 500, [{ ...building, status: 'operational' }], 320, palette.accentGlow);

    expect(strokes).toEqual(Array.from({ length: 3 }, () => ({
      color: palette.accentGlow,
      alpha: 0.36,
    })));
    expect(ctx.globalAlpha).toBe(0.63);
    expect(ctx.save).toHaveBeenCalledOnce();
    expect(ctx.restore).toHaveBeenCalledOnce();
  });
});