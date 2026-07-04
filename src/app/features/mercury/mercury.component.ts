import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  output,
  signal,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryStartingBuildService } from '@app/core/systems/mercury-starting-build.service';
import { MercuryGridComponent } from './mercury-grid/mercury-grid.component';
import { MercurySidebarComponent } from './mercury-hud/sidebar/sidebar.component';
import { MercuryQueueBarComponent } from './mercury-hud/queue-bar/queue-bar.component';
import { BuildingInfoComponent } from './mercury-hud/building-info/building-info.component';
import { MercuryZoneSelectComponent } from './mercury-hud/zone-select/zone-select.component';
import { MercuryOreTooltipComponent } from './mercury-hud/ore-tooltip/ore-tooltip.component';
import { MercuryEnergyBarComponent } from './mercury-hud/energy-bar/energy-bar.component';

interface ActiveBuildingInfo {
  buildingId: string;
  placedId: string;
  slotId: string | null;
}

@Component({
  selector: 'app-mercury',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MercuryGridComponent,
    MercurySidebarComponent,
    MercuryQueueBarComponent,
    BuildingInfoComponent,
    MercuryZoneSelectComponent,
    MercuryOreTooltipComponent,
    MercuryEnergyBarComponent,
  ],
  templateUrl: './mercury.component.html',
  styleUrl: './mercury.component.scss',
})
export class MercuryComponent {
  readonly gameState = inject(GameStateService);
  readonly data = inject(DataService);
  readonly startingBuild = inject(MercuryStartingBuildService);

  readonly backToOrrery = output<void>();

  /** The building id currently selected for placement. Null = inspect/idle mode. */
  readonly selectedBuildingId = signal<string | null>(null);

  /** Populated when the player clicks an occupied tile; drives the building-info panel. */
  readonly activeBuildingInfo = signal<ActiveBuildingInfo | null>(null);
  readonly minimapJumpTarget = signal<{ col: number; row: number } | null>(null);

  constructor() {
    effect(() => {
      const zone = this.gameState.mercurySelectedZone();
      const step = this.gameState.mercuryStartingBuildStep();
      const complete = this.gameState.mercuryStartingBuildComplete();
      if (zone && step === 0 && !complete) {
        this.startingBuild.beginFlow();
      }
    });
  }

  clearSelection(): void {
    this.selectedBuildingId.set(null);
    this.activeBuildingInfo.set(null);
  }

  onMinimapJump(target: { col: number; row: number }): void {
    this.minimapJumpTarget.set({ col: target.col, row: target.row });
  }

  onZoneSelected(target: { col: number; row: number }): void {
    this.minimapJumpTarget.set({ col: target.col, row: target.row });
  }

  onTileClicked(event: {
    col: number;
    row: number;
    hasBuilding: boolean;
    terrain: string;
    slotId: string | null;
  }): void {
    const currentStep = this.startingBuild.currentStepDef();
    if (this.startingBuild.isActive() && currentStep && !event.hasBuilding) {
      const placed = this.gameState.mercuryBuildings().find((b) => {
        if (b.buildingId !== currentStep.buildingId) return false;
        const fp = this.data.getMercuryBuilding(b.buildingId)?.footprint ?? [[0, 0], [1, 0], [0, 1], [1, 1]];
        return (fp as [number, number][]).some(
          ([dc, dr]) => b.col + dc === event.col && b.row + dr === event.row,
        );
      });
      if (placed) {
        this.startingBuild.advanceStep();
      }
    }

    if (event.hasBuilding) {
      // Footprint-aware lookup: the clicked tile may be any of the 4 footprint cells,
      // not just the anchor (b.col / b.row).
      const DEFAULT_FP: readonly [number, number][] = [[0,0],[1,0],[0,1],[1,1]];
      const placed = this.gameState.mercuryBuildings().find((b) => {
        const fp = this.data.getMercuryBuilding(b.buildingId)?.footprint ?? DEFAULT_FP;
        return (fp as [number, number][]).some(
          ([dc, dr]) => b.col + dc === event.col && b.row + dr === event.row,
        );
      });
      if (placed) {
        this.activeBuildingInfo.set({
          buildingId: placed.buildingId,
          placedId: placed.id,
          slotId: event.slotId,
        });
        // Cannot place a building while the info panel is open.
        this.selectedBuildingId.set(null);
        return;
      }
    }
    // Close any open info panel when clicking an empty tile.
    this.activeBuildingInfo.set(null);
    // Zone selection (Block 9.7) wired here later.
  }

  onSidebarBuildingSelected(buildingId: string | null): void {
    if (this.startingBuild.isActive()) {
      this.selectedBuildingId.set(null);
      return;
    }
    this.selectedBuildingId.set(buildingId);
  }
}
