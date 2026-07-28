import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  output,
  signal,
  untracked,
} from '@angular/core';
import type { MercuryOnboardingModalContent } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryStartingBuildService } from '@app/core/systems/mercury-starting-build.service';
import { MercuryGridComponent } from './mercury-grid/mercury-grid.component';
import { MercurySidebarComponent } from './mercury-hud/sidebar/sidebar.component';
import { MercuryQueueBarComponent } from './mercury-hud/queue-bar/queue-bar.component';
import { BuildingInfoComponent } from './mercury-hud/building-info/building-info.component';
import { MercuryZoneSelectComponent } from './mercury-hud/zone-select/zone-select.component';
import { MercuryOreTooltipComponent } from './mercury-hud/ore-tooltip/ore-tooltip.component';
import { MercuryEnergyBarComponent } from './mercury-hud/energy-bar/energy-bar.component';
import { MercuryOnboardingModalComponent } from './mercury-onboarding-modal/mercury-onboarding-modal.component';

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
    MercuryOnboardingModalComponent,
  ],
  templateUrl: './mercury.component.html',
  styleUrl: './mercury.component.scss',
})
export class MercuryComponent {
  readonly gameState = inject(GameStateService);
  readonly data = inject(DataService);
  readonly debug = inject(DebugService);
  readonly startingBuild = inject(MercuryStartingBuildService);

  readonly backToOrrery = output<void>();

  /** The building id currently selected for placement. Null = inspect/idle mode. */
  readonly selectedBuildingId = signal<string | null>(null);

  /** Populated when the player clicks an occupied tile; drives the building-info panel. */
  readonly activeBuildingInfo = signal<ActiveBuildingInfo | null>(null);
  readonly minimapJumpTarget = signal<{ col: number; row: number } | null>(null);
  readonly onboardingModal = signal<MercuryOnboardingModalContent | null>(null);
  readonly powerModalOpen = signal(false);
  readonly powerModalContent = computed<MercuryOnboardingModalContent>(() => {
    const fusion = this.data.getMercuryBuilding('fusion_reactor');
    const fusionCount = this.gameState.mercuryBuildings()
      .filter((building) => building.buildingId === 'fusion_reactor').length;
    const fusionAvailable = fusion !== undefined
      && (fusion.unlockCondition === null
        || this.gameState.completedTechs().includes(fusion.unlockCondition))
      && (fusion.maxInstances === null || fusionCount < fusion.maxInstances);
    return {
      title: 'More power required',
      body: fusionAvailable
        ? 'We need more power. Build more solar arrays, fusion reactors, or Dyson panels.'
        : 'We need more power. Build more solar arrays or Dyson panels.',
      icon: 'assets/svg/buildings/solar-array.svg',
    };
  });

  constructor() {
    effect(() => {
      const zone = this.gameState.mercurySelectedZone();
      const step = this.gameState.mercuryStartingBuildStep();
      const complete = this.gameState.mercuryStartingBuildComplete();
      const setupDisabled = this.debug.disableMercurySetup();
      untracked(() => {
        if (setupDisabled) {
          this.onboardingModal.set(null);
          return;
        }
        if (!zone || complete || this.onboardingModal()) return;
        this.showOnboardingModal(step);
      });
    });
  }

  confirmOnboarding(): void {
    const shouldBeginFlow = this.gameState.mercuryStartingBuildStep() === 0;
    this.onboardingModal.set(null);
    if (shouldBeginFlow) this.startingBuild.beginFlow();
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

  devGiveResources(): void {
    this.gameState.updateMercuryResources({ commonOre: 500, rareMetals: 500, polarVolatiles: 500 });
  }

  showPowerModal(): void {
    this.powerModalOpen.set(true);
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
        const anchorSlot = this.data.getMercuryMapData()?.slots.find(
          (slot) => slot.col === placed.col && slot.row === placed.row
        );
        this.activeBuildingInfo.set({
          buildingId: placed.buildingId,
          placedId: placed.id,
          slotId: anchorSlot?.id ?? event.slotId,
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

  private showOnboardingModal(step: number): void {
    const onboarding = this.data.getMercuryOnboarding();
    if (!onboarding) return;
    if (step === 0) {
      this.onboardingModal.set(onboarding.intro);
      return;
    }
    const stepContent = onboarding.steps.find((item) => item.step === step);
    if (!stepContent) return;
    const building = this.data.getMercuryBuilding(stepContent.buildingId);
    this.onboardingModal.set({
      title: building?.displayName ?? stepContent.buildingId,
      body: stepContent.body,
      icon: `assets/svg/buildings/${stepContent.buildingId.replace(/_/g, '-')}.svg`,
    });
  }
}
