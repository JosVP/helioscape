import { isInBounds, toGrid } from '@app/shared/utils/mercury-isometric.utils';
import {
  GRID_COLS,
  GRID_ROWS,
  ORIGIN_Y,
  type TilePos,
} from './mercury-grid.config';
import { GRID_SCALE_X, moveKeyboardTile } from './mercury-grid-camera';

export interface MercuryGridScreenState {
  readonly viewW: number;
  readonly panX: number;
  readonly panY: number;
}

export type MercuryGridKeyAction =
  | { readonly kind: 'move'; readonly tile: TilePos }
  | { readonly kind: 'deselect' }
  | { readonly kind: 'toggle-debug' }
  | { readonly kind: 'activate'; readonly tile: TilePos }
  | { readonly kind: 'none' };

export function tileFromScreenPoint(
  screenX: number,
  screenY: number,
  state: MercuryGridScreenState,
): TilePos | null {
  const originX = state.viewW / 2;
  const drawX = originX + (screenX - originX) / GRID_SCALE_X;
  const tile = toGrid(drawX - state.panX, screenY - state.panY, originX, ORIGIN_Y);
  return isInBounds(tile.col, tile.row, GRID_COLS, GRID_ROWS) ? tile : null;
}

export function getMercuryGridKeyAction(event: KeyboardEvent, hoverTile: TilePos | null): MercuryGridKeyAction {
  const moves: Record<string, { dc: number; dr: number }> = {
    ArrowLeft: { dc: -1, dr: 0 },
    ArrowRight: { dc: 1, dr: 0 },
    ArrowUp: { dc: 0, dr: -1 },
    ArrowDown: { dc: 0, dr: 1 },
  };

  const move = moves[event.key];
  if (move) {
    return { kind: 'move', tile: moveKeyboardTile(hoverTile, move.dc, move.dr) };
  }
  if (event.key === 'Escape') return { kind: 'deselect' };
  if ((event.key === 'd' || event.key === 'D') && event.shiftKey) return { kind: 'toggle-debug' };
  if ((event.key === 'Enter' || event.key === ' ') && hoverTile) return { kind: 'activate', tile: hoverTile };
  return { kind: 'none' };
}
