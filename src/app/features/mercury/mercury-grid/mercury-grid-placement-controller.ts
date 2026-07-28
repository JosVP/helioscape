import type { MercuryGridInteractionService } from './mercury-grid-interaction.service';
import { formatPlacementAnnouncement } from './mercury-grid-presenter';

export interface MercuryGridTileClickEvent {
  readonly col: number;
  readonly row: number;
  readonly hasBuilding: boolean;
  readonly terrain: string;
  readonly slotId: string | null;
}

export interface MercuryGridPlacementCallbacks {
  readonly announce: (message: string) => void;
  readonly emitTileClick: (event: MercuryGridTileClickEvent) => void;
  readonly requestPower: () => void;
}

export class MercuryGridPlacementController {
  constructor(
    private readonly interaction: MercuryGridInteractionService,
    private readonly freshlyPlaced: Map<string, number>,
    private readonly callbacks: MercuryGridPlacementCallbacks,
  ) {}

  handleTile(
    col: number,
    row: number,
    selectedBuildingId: string | null,
    ignorePlacementCost: boolean,
  ): void {
    const result = this.interaction.handlePlacementOrSelection(
      col,
      row,
      selectedBuildingId,
      ignorePlacementCost,
    );
    if (result.announcement) {
      this.callbacks.announce(formatPlacementAnnouncement(result.announcement, col, row));
    }
    if (result.placementReason === 'insufficient_power') {
      this.callbacks.requestPower();
    }
    if (result.flashedTiles.length > 0) {
      const now = performance.now();
      for (const tile of result.flashedTiles) {
        this.freshlyPlaced.set(`${tile.col},${tile.row}`, now);
      }
    }
    this.callbacks.emitTileClick({
      col,
      row,
      hasBuilding: result.hasBuilding,
      terrain: result.terrain,
      slotId: result.slotId,
    });
  }
}
