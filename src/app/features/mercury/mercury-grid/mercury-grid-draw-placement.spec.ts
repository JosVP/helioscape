import { describe, expect, it, vi } from 'vitest';
import type { MercuryBuilding, PlacementResult } from '@app/core/models';
import { BUILDING_SPRITES_KEY } from './mercury-building-sprites';
import { drawPlacementPreview } from './mercury-grid-draw-placement';

const definition: MercuryBuilding = {
  id: 'solar_array',
  displayName: 'Solar Array',
  description: 'Test building',
  category: 'buildings',
  cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
  energyDrawGw: -8,
  buildTimeYears: 2,
  repeatable: true,
  maxInstances: null,
  unlockCondition: null,
  placementRule: 'flat',
  footprint: [[0, 0], [1, 0], [0, 1], [1, 1]],
  sprite: { col: 0, row: 0 },
  effects: [],
};

describe('drawPlacementPreview', () => {
  it('draws mixed tile validity and the selected building hologram', () => {
    const fillColors: string[] = [];
    const drawOrder: string[] = [];
    const rawContext: Partial<CanvasRenderingContext2D> = {
      fillStyle: '',
      strokeStyle: '',
      filter: 'none',
      globalAlpha: 1,
      lineWidth: 1,
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      fill: vi.fn(() => {
        fillColors.push(String(rawContext.fillStyle));
        drawOrder.push('tile');
      }),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      drawImage: vi.fn(() => drawOrder.push('building')),
      save: vi.fn(),
      restore: vi.fn(),
    };
    const ctx = rawContext as CanvasRenderingContext2D;
    const image = {
      complete: true,
      naturalWidth: 1254,
      naturalHeight: 1254,
    } as HTMLImageElement;
    const placement: PlacementResult = {
      valid: false,
      reason: 'occupied',
      footprintTiles: [[10, 10], [11, 10], [10, 11], [11, 11]],
      blockedTiles: [[11, 11]],
    };

    drawPlacementPreview({
      ctx,
      imageCache: new Map([[BUILDING_SPRITES_KEY, image]]),
      definition,
      placement,
      anchorCol: 10,
      anchorRow: 10,
      originX: 320,
      timestamp: 0,
      reducedMotion: true,
    });

    expect(fillColors.filter((color) => color === '#44ff88')).toHaveLength(3);
    expect(fillColors.filter((color) => color === '#ff4444')).toHaveLength(1);
    expect(ctx.drawImage).toHaveBeenCalledOnce();
    expect(drawOrder[0]).toBe('building');
    expect(drawOrder.slice(1)).toEqual(['tile', 'tile', 'tile', 'tile']);
  });
});
