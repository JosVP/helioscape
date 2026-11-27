import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { DysonService } from '@app/core/systems/dyson.service';
import type { MercuryBuilding, MercuryComponent } from '@app/core/services/data.service';
import type { MercuryQueueEntry, PlacedBuilding } from '@app/core/models';

interface EnrichedQueueItem {
  entry: MercuryQueueEntry;
  def: MercuryComponent | MercuryBuilding;
  isUnit: boolean;
  spriteCol: number;
  spriteRow: number;
}

interface BuildingQueueItem {
  placed: PlacedBuilding;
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
    return this.gameState.mercuryBuildQueue()
      .map((entry): EnrichedQueueItem | null => {
        const component = this.data.getMercuryComponent(entry.componentId);
        if (component) {
          return { entry, def: component, isUnit: false, spriteCol: 0, spriteRow: 0 };
        }
        const unit = this.data.getMercuryBuilding(entry.componentId);
        return unit?.category === 'units' ? {
          entry,
          def: unit,
          isUnit: true,
          spriteCol: unit.sprite?.col ?? 0,
          spriteRow: unit.sprite?.row ?? 0,
        } : null;
      })
      .filter((item): item is EnrichedQueueItem => item !== null);
  });

  readonly buildingQueue = computed((): BuildingQueueItem[] =>
    this.gameState.mercuryBuildings()
      .filter((placed) => placed.status === 'building')
      .map((placed) => {
        const def = this.data.getMercuryBuilding(placed.buildingId);
        return def ? { placed, def } : null;
      })
      .filter((item): item is BuildingQueueItem => item !== null)
  );

  /** Prefer authored icons, including cloud-settlement components with snake_case IDs. */
  getComponentIconPath(componentId: string): string {
    const icon = this.data.getMercuryComponent(componentId)?.icon;
    if (icon) return icon;
    const name = componentId.replace(/([A-Z])/g, (match) => `-${match.toLowerCase()}`)
      .replaceAll('_', '-');
    return `assets/ai/svg/components/${name}.svg`;
  }
}
