import type { MercuryBuilding } from '@app/core/models';
import { HALF_H, HALF_W, TILE_W } from '@app/shared/utils/mercury-isometric.utils';
import { getMercuryBuildingSpriteOffset } from './mercury-building-sprite-offsets.config';

export const BUILDING_SPRITES_KEY = '__mercury_buildings';
export const BUILDING_SPRITES_PATH = '/assets/ai/png/mercury/buildings-front.png';
const SPRITES_PER_AXIS = 3;
const SOURCE_CELL_SIZE = 418;

interface SpriteAlphaBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const SPRITE_ALPHA_BOUNDS: Readonly<Record<string, SpriteAlphaBounds>> = {
  '0,0': { x: 91, y: 134, width: 247, height: 209 },
  '1,0': { x: 22, y: 163, width: 361, height: 180 },
  '2,0': { x: 76, y: 142, width: 267, height: 216 },
  '0,1': { x: 96, y: 93, width: 256, height: 172 },
  '1,1': { x: 69, y: 72, width: 265, height: 212 },
  '2,1': { x: 107, y: 78, width: 177, height: 187 },
  '0,2': { x: 73, y: 34, width: 281, height: 194 },
  '1,2': { x: 77, y: 25, width: 267, height: 206 },
  '2,2': { x: 108, y: 67, width: 161, height: 138 },
};

export interface MercurySpriteDrawOptions {
  readonly alpha?: number;
  readonly filter?: string;
}

export interface MercurySpriteBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function getMercuryBuildingSpriteBounds(
  cx: number,
  cy: number,
  definition: MercuryBuilding | undefined
): MercurySpriteBounds {
  const footprint = definition?.footprint ?? [[0, 0]];
  const cols = Math.max(1, ...footprint.map(([col]) => col + 1));
  const rows = Math.max(1, ...footprint.map(([, row]) => row + 1));
  const layoutWidth = cols * TILE_W;
  const layoutHeight = rows * TILE_W;
  const sprite = definition?.sprite;
  const alpha = sprite
    ? SPRITE_ALPHA_BOUNDS[`${sprite.col},${sprite.row}`]
    : undefined;
  const offset = getMercuryBuildingSpriteOffset(definition?.id);
  return {
    x: cx - HALF_W + offset.x,
    y: cy - HALF_H + offset.y,
    width: alpha ? layoutWidth * alpha.width / SOURCE_CELL_SIZE : layoutWidth,
    height: alpha ? layoutHeight * alpha.height / SOURCE_CELL_SIZE : layoutHeight,
  };
}

export function drawMercuryBuildingSprite(
  ctx: CanvasRenderingContext2D,
  imageCache: Map<string, HTMLImageElement>,
  cx: number,
  cy: number,
  definition: MercuryBuilding | undefined,
  options: MercurySpriteDrawOptions = {}
): boolean {
  const sprite = definition?.sprite;
  const image = imageCache.get(BUILDING_SPRITES_KEY);
  if (!sprite || !image?.complete || image.naturalWidth === 0) return false;

  const sourceWidth = image.naturalWidth / SPRITES_PER_AXIS;
  const sourceHeight = image.naturalHeight / SPRITES_PER_AXIS;
  const footprint = definition?.footprint ?? [[0, 0]];
  const cols = Math.max(1, ...footprint.map(([col]) => col + 1));
  const rows = Math.max(1, ...footprint.map(([, row]) => row + 1));
  const destinationWidth = cols * TILE_W;
  const destinationHeight = rows * TILE_W;
  const alpha = SPRITE_ALPHA_BOUNDS[`${sprite.col},${sprite.row}`];
  const offset = getMercuryBuildingSpriteOffset(definition?.id);
  const destinationX = cx - HALF_W
    - (alpha ? destinationWidth * alpha.x / SOURCE_CELL_SIZE : 0)
    + offset.x;
  const destinationY = cy - HALF_H
    - (alpha ? destinationHeight * alpha.y / SOURCE_CELL_SIZE : 0)
    + offset.y;
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.filter = options.filter ?? 'none';
  ctx.drawImage(
    image,
    sprite.col * sourceWidth,
    sprite.row * sourceHeight,
    sourceWidth,
    sourceHeight,
    destinationX,
    destinationY,
    destinationWidth,
    destinationHeight
  );
  ctx.restore();
  return true;
}
