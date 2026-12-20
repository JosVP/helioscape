import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { getMercuryWorkMonthCounts } from '@app/core/models/mercury-work-progress';
import type { MercuryWorkMonthCounts } from '@app/core/models/mercury-work-progress';
import type { MercuryQueueEntry, PlacedBuilding } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { canCancelMercuryBuildOrder, getMercuryBuildOrderGroups }
  from '@app/core/services/game-state/mercury-build-order.reducer';
import { DataService } from '@app/core/services/data.service';
import { DysonService } from '@app/core/systems/dyson.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import type { MercuryBuilding, MercuryComponent } from '@app/core/services/data.service';

interface MercuryBuildOrderPosition {
  id: string;
  index: number;
  count: number;
  firstEntryId: string;
  canCancel: boolean;
}

interface EnrichedQueueItem {
  entry: MercuryQueueEntry;
  work: MercuryWorkMonthCounts;
  def: MercuryComponent | MercuryBuilding;
  isUnit: boolean;
  spriteCol: number;
  spriteRow: number;
  orderPosition: MercuryBuildOrderPosition | null;
}

interface BuildingQueueItem {
  placed: PlacedBuilding;
  work: MercuryWorkMonthCounts;
  def: MercuryBuilding;
}

@Component({
  selector: 'app-mercury-queue-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, TitleCasePipe],
  templateUrl: './queue-bar.component.html',
  styleUrl: './queue-bar.component.scss',
})
export class MercuryQueueBarComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly mercuryBuild = inject(MercuryBuildService);
  readonly dyson = inject(DysonService);

  readonly dysonLaunchRateTrillions = computed(() =>
    this.dyson.dysonPanelsLaunchedPerYear() / 1e12);
  readonly dysonLaunchCapacityTrillions = computed(() =>
    this.dyson.dysonLaunchCapacityPerYear() / 1e12);
  readonly dysonProductionTrillions = computed(() => this.dyson.dysonPanelsPerYear() / 1e12);
  readonly dysonStatus = computed(() => {
    if (!this.dyson.hasOperationalMassDriver()) return 'We need an operational mass driver.';
    if (!this.dyson.hasOperationalPanelFactory()) return 'We need an operational factory.';
    if (this.dyson.dysonProductionPaused()) {
      return 'We pause panel production and launch while construction or fabrication is underway.';
    }
    return this.dyson.isLaunchBottlenecked()
      ? 'Our mass drivers limit launches; surplus panels wait in the backlog.'
      : 'We launch available panels within mass-driver capacity.';
  });
  readonly dysonBacklogTrillions = computed(() =>
    this.gameState.dysonPanelsAwaitingLaunch() / 1e12);
  readonly dysonLaunchProgressMax = computed(() =>
    Math.max(1, this.dysonLaunchCapacityTrillions()));
  readonly dysonAriaLabel = computed(() => {
    if (!this.dyson.hasOperationalMassDriver()) return 'Dyson array requires an operational mass driver';
    if (!this.dyson.hasOperationalPanelFactory()) return 'Dyson array requires an operational factory';
    if (this.dyson.dysonProductionPaused()) return this.dysonStatus();
    const rate = this.dysonLaunchRateTrillions();
    const backlog = this.dysonBacklogTrillions();
    return `${rate} trillion panels launched per year; factory output ${this.dysonProductionTrillions()}`
      + ` trillion per year; launch capacity ${this.dysonLaunchCapacityTrillions()} trillion per year${backlog > 0
      ? `; ${backlog} trillion panels awaiting launch` : ''}`;
  });

  readonly queue = computed((): EnrichedQueueItem[] => {
    const entries = this.gameState.mercuryBuildQueue();
    const groups = getMercuryBuildOrderGroups(entries);
    const orderPositions = new Map<string, MercuryBuildOrderPosition>();
    groups.forEach((group, index) => {
      const firstEntry = group.entries[0];
      if (!firstEntry) return;
      for (const entry of group.entries) {
        orderPositions.set(entry.id, {
          id: group.id, index, count: groups.length, firstEntryId: firstEntry.id,
          canCancel: canCancelMercuryBuildOrder(entries, firstEntry.id),
        });
      }
    });
    return entries
      .map((entry): EnrichedQueueItem | null => {
        const component = this.data.getMercuryComponent(entry.componentId);
        if (component) {
          return {
            entry,
            work: getMercuryWorkMonthCounts(entry.progressYears, entry.totalYears,
              this.gameState.mercuryFabricationSpeedMultiplier()),
            def: component,
            isUnit: false,
            spriteCol: 0,
            spriteRow: 0,
            orderPosition: orderPositions.get(entry.id) ?? null,
          };
        }
        const unit = this.data.getMercuryBuilding(entry.componentId);
        return unit?.category === 'units' ? {
          entry,
          work: getMercuryWorkMonthCounts(entry.progressYears, entry.totalYears,
            this.gameState.mercuryFabricationSpeedMultiplier()),
          def: unit,
          isUnit: true,
          spriteCol: unit.sprite?.col ?? 0,
          spriteRow: unit.sprite?.row ?? 0,
          orderPosition: orderPositions.get(entry.id) ?? null,
        } : null;
      })
      .filter((item): item is EnrichedQueueItem => item !== null);
  });

  readonly buildingQueue = computed((): BuildingQueueItem[] =>
    this.gameState.mercuryBuildings()
      .filter((placed) => placed.status === 'building')
      .map((placed) => {
        const def = this.data.getMercuryBuilding(placed.buildingId);
        return def ? {
          placed,
          work: getMercuryWorkMonthCounts(placed.buildProgressYears, placed.totalBuildYears),
          def,
        } : null;
      })
      .filter((item): item is BuildingQueueItem => item !== null)
  );

  canMoveOrder(item: EnrichedQueueItem, direction: 'up' | 'down'): boolean {
    const position = item.orderPosition;
    return position !== null && position.index > 0
      && (direction === 'up' || position.index < position.count - 1);
  }

  moveOrder(item: EnrichedQueueItem, direction: 'up' | 'down'): void {
    if (item.orderPosition && item.entry.id === item.orderPosition.firstEntryId
      && this.canMoveOrder(item, direction)) {
      this.mercuryBuild.moveQueueOrder(item.orderPosition.id, direction);
    }
  }

  cancelQueueEntry(item: EnrichedQueueItem): void {
    if (item.orderPosition?.canCancel && item.entry.id === item.orderPosition.firstEntryId) {
      this.mercuryBuild.cancelQueueEntry(item.entry.id);
    }
  }

  cancelBuilding(item: BuildingQueueItem): void {
    if (item.placed.buildProgressYears === 0) this.mercuryBuild.cancelBuilding(item.placed.id);
  }

  /** Prefer authored icons, including cloud-settlement components with snake_case IDs. */
  getComponentIconPath(componentId: string): string {
    const icon = this.data.getMercuryComponent(componentId)?.icon;
    if (icon) return icon;
    const name = componentId.replace(/([A-Z])/g, (match) => `-${match.toLowerCase()}`)
      .replaceAll('_', '-');
    return `assets/ai/svg/components/${name}.svg`;
  }
}
