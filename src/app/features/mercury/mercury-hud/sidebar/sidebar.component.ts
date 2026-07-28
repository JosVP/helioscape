import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import type { MercuryBuilding } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryMinimapComponent } from '../minimap/minimap.component';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';
import { MercurySidebarReservationsComponent } from './sidebar-reservations.component';
import { MercurySidebarSpaceTabComponent } from './sidebar-space-tab.component';
import { MercurySidebarUpgradesTabComponent } from './sidebar-upgrades-tab.component';

interface SidebarTab {
  id: 'buildings' | 'units' | 'upgrades' | 'space';
  label: string;
}

@Component({
  selector: 'app-mercury-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MercuryMinimapComponent,
    MercurySidebarReservationsComponent,
    MercurySidebarSpaceTabComponent,
    MercurySidebarUpgradesTabComponent,
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class MercurySidebarComponent {
  private readonly dataService = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  private readonly sidebarLogic = inject(MercurySidebarLogicService);

  readonly buildingSelected = output<string | null>();
  readonly powerRequired = output<void>();
  readonly minimapJump = output<{ col: number; row: number }>();
  readonly viewportRect = input<{ col: number; row: number; cols: number; rows: number } | null>(
    null
  );
  readonly buildingSelectionLocked = input(false);
  readonly activeTab = signal<'buildings' | 'units' | 'upgrades' | 'space'>('buildings');
  readonly selectedBuildingId = signal<string | null>(null);

  readonly tabs: SidebarTab[] = [
    { id: 'buildings', label: 'Buildings' },
    { id: 'units', label: 'Units' },
    { id: 'upgrades', label: 'Upgrades' },
    { id: 'space', label: 'Space' },
  ];

  readonly filteredBuildings = computed((): MercuryBuilding[] => {
    const activeTab = this.activeTab();
    if (activeTab !== 'buildings' && activeTab !== 'units') return [];

    const completedTechs = this.gameState.completedTechs();
    const placedBuildings = this.gameState.mercuryBuildings();
    return this.dataService
      .getAllMercuryBuildings()
      .filter((building) => building.category === activeTab)
      .filter(
        (building) =>
          building.unlockCondition === null || completedTechs.includes(building.unlockCondition)
      )
      .filter(
        (building) =>
          building.maxInstances === null ||
          placedBuildings.filter((placed) => placed.buildingId === building.id).length <
            building.maxInstances
      );
  });

  readonly minerPoolCount = computed(() => this.gameState.mercuryMiners().poolCount);

  canTrainUnit(unit: MercuryBuilding): boolean {
    return this.sidebarLogic.canTrainUnit(unit);
  }

  trainUnit(unitId: string): void {
    if (unitId === 'miner') this.mercuryBuild.trainMiner();
  }

  selectBuilding(id: string): void {
    if (this.buildingSelectionLocked()) return;
    const definition = this.dataService.getMercuryBuilding(id);
    if (definition && this.isPowerBlocked(definition)) {
      this.powerRequired.emit();
      return;
    }
    const nextId = this.selectedBuildingId() === id ? null : id;
    this.selectedBuildingId.set(nextId);
    this.buildingSelected.emit(nextId);
  }

  isPowerBlocked(building: MercuryBuilding): boolean {
    return !this.mercuryBuild.hasPowerForBuilding(building);
  }

  getBuildingSpriteCol(buildingId: string): number {
    return this.dataService.getMercuryBuilding(buildingId)?.sprite?.col ?? 0;
  }

  getBuildingSpriteRow(buildingId: string): number {
    return this.dataService.getMercuryBuilding(buildingId)?.sprite?.row ?? 0;
  }

  onMinimapJump(target: { col: number; row: number }): void {
    this.minimapJump.emit(target);
  }
}
