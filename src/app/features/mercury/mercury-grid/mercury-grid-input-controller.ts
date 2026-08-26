import type { DebugService } from '@app/core/services/debug.service';
import type { GameStateService } from '@app/core/services/game-state.service';
import { getMercuryGridKeyAction, tileFromScreenPoint } from './mercury-grid-input';
import type { TilePos } from './mercury-grid.config';
import type { MercuryGridHoverState } from './mercury-grid-hover-state';
import type { MercuryGridViewport } from './mercury-grid-viewport';

export interface MercuryGridInputControllerCallbacks {
  readonly activateTile: (tile: TilePos) => void;
  readonly canActivateWhilePaused: () => boolean;
  readonly announce: (message: string) => void;
  readonly deselect: () => void;
}

export class MercuryGridInputController {
  constructor(
    private readonly gameState: GameStateService,
    private readonly debug: DebugService,
    private readonly viewport: MercuryGridViewport,
    private readonly hover: MercuryGridHoverState,
    private readonly callbacks: MercuryGridInputControllerCallbacks
  ) {}

  onMouseMove(event: MouseEvent): void {
    if (this.gameState.isPaused()) return;
    this.viewport.setEdgeScroll(event.offsetX, event.offsetY);
    this.hover.setMousePosition(event.offsetX, event.offsetY);
    this.hover.updateFromScreenPoint(event.offsetX, event.offsetY);
  }

  onMouseLeave(): void {
    this.viewport.clearEdgeScroll();
    this.hover.clearAll();
  }

  onContextMenu(event: MouseEvent): void {
    if (this.debug.enableRightClick()) return;
    event.preventDefault();
    event.stopPropagation();
    this.onClick(event);
  }

  onClick(event: MouseEvent): void {
    if (this.gameState.isPaused() && !this.callbacks.canActivateWhilePaused()) return;
    const tile = tileFromScreenPoint(event.offsetX, event.offsetY, this.viewport.screenState());
    if (!tile) return;
    this.callbacks.activateTile(tile);
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.gameState.isPaused() && !this.callbacks.canActivateWhilePaused()) return;
    const action = getMercuryGridKeyAction(event, this.hover.tile);
    if (action.kind === 'none') return;

    event.preventDefault();
    if (action.kind === 'move') this.hover.updateFromTile(action.tile);
    if (action.kind === 'deselect') this.callbacks.deselect();
    if (action.kind === 'toggle-debug') this.toggleDebugOverlay();
    if (action.kind === 'activate') this.callbacks.activateTile(action.tile);
  }

  private toggleDebugOverlay(): void {
    this.debug.toggleDebugEnabled();
    this.callbacks.announce(
      this.debug.debugEnabled() ? 'Debug overlay enabled.' : 'Debug overlay disabled.'
    );
  }
}
