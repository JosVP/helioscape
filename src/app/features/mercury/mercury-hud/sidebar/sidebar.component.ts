import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import type { MercuryBuilding } from '@app/core/services/data.service';
import type { ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryMinimapComponent } from '../minimap/minimap.component';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';
import { MercurySidebarReservationsComponent } from './sidebar-reservations.component';
import { MercurySidebarSpaceTabComponent } from './sidebar-space-tab.component';
import { MercurySidebarUpgradesTabComponent } from './sidebar-upgrades-tab.component';

interface SidebarTab {
  id: 'build' | 'upgrades' | 'space';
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
  readonly minimapJump = output<{ col: number; row: number }>();
  readonly viewportRect = input<{ col: number; row: number; cols: number; rows: number } | null>(
    null
  );
  readonly buildingSelectionLocked = input(false);
  readonly activeTab = signal<'build' | 'upgrades' | 'space'>('build');
  readonly selectedBuildingId = signal<string | null>(null);

  readonly tabs: SidebarTab[] = [
    { id: 'build', label: 'Build' },
    { id: 'upgrades', label: 'Upgrades' },
    { id: 'space', label: 'Space' },
  ];

  readonly filteredBuildings = computed((): MercuryBuilding[] => {
    if (this.activeTab() !== 'build') return [];
    return this.availableDefinitions('buildings');
  });

  readonly filteredUnits = computed((): MercuryBuilding[] => {
    if (this.activeTab() !== 'build') return [];
    return this.availableDefinitions('units');
  });

  private availableDefinitions(category: 'buildings' | 'units'): MercuryBuilding[] {
    const completedTechs = this.gameState.completedTechs();
    return this.dataService
      .getAllMercuryBuildings()
      .filter((building) => building.category === category)
      .filter(
        (building) =>
          building.unlockCondition === null || completedTechs.includes(building.unlockCondition)
      );
  }

  readonly minerPoolCount = computed(() => this.gameState.mercuryMiners().poolCount);

  constructor() {
    effect(() => {
      const id = this.selectedBuildingId();
      const definition = id ? this.dataService.getMercuryBuilding(id) : undefined;
      if (definition && this.sidebarLogic.buildingBlockReason(definition)) {
        this.selectedBuildingId.set(null);
        this.buildingSelected.emit(null);
      }
    });
  }

  canTrainUnit(unit: MercuryBuilding): boolean {
    return this.sidebarLogic.canTrainUnit(unit);
  }

  paymentCost(cost: Readonly<ResourceStore>): Readonly<ResourceStore> {
    return this.gameState.quoteMercuryPayment(cost);
  }

  canAffordBuilding(building: MercuryBuilding): boolean {
    return this.sidebarLogic.canAffordBuilding(building);
  }

  buildingBlockReason(building: MercuryBuilding): string | null {
    return this.sidebarLogic.buildingBlockReason(building);
  }

  trainUnit(unitId: string): void {
    if (unitId === 'miner') this.mercuryBuild.trainMiner();
  }

  selectBuilding(id: string): void {
    if (this.buildingSelectionLocked()) return;
    const definition = this.dataService.getMercuryBuilding(id);
    if (!definition) return;
    if (this.selectedBuildingId() !== id && this.buildingBlockReason(definition)) return;
    const nextId = this.selectedBuildingId() === id ? null : id;
    this.selectedBuildingId.set(nextId);
    this.buildingSelected.emit(nextId);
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
