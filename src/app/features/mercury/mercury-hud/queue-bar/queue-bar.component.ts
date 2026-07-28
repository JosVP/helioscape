import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import type { MercuryBuilding, MercuryComponent } from '@app/core/services/data.service';
import type { MercuryQueueEntry, PlacedBuilding } from '@app/core/models';

interface EnrichedQueueItem {
  entry: MercuryQueueEntry;
  def: MercuryComponent;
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

  readonly dysonPanelRate = computed((): number => {
    const operational = this.gameState.mercuryBuildings().filter((b) => b.status === 'operational');
    const bonus = operational.reduce((sum, placed) => {
      const def = this.data.getMercuryBuilding(placed.buildingId);
      if (!def) return sum;
      return sum + def.effects
        .filter((effect) => effect.type === 'dyson_panels_per_year')
        .reduce((effectSum, effect) => effectSum + (effect.amount ?? 0), 0);
    }, 0);

    // Keep queue-bar numbers aligned with DysonService throughput incl. overdrive.
    return (2 + bonus) * this.gameState.effectiveDysonMultiplier();
  });

  /** True when the Mercury build queue is non-empty and Dyson production is paused. */
  readonly dysonQueuePaused = computed(() => this.gameState.mercuryBuildQueue().length > 0);

  readonly queue = computed((): EnrichedQueueItem[] => {
    return this.gameState.mercuryBuildQueue()
      .map((entry) => {
        const def = this.data.getMercuryComponent(entry.componentId);
        return def ? { entry, def } : null;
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

  /** camelCase component id → kebab-case filename, e.g. precipitationEngine → precipitation-engine */
  getComponentIconPath(componentId: string): string {
    return componentId.replace(/([A-Z])/g, (m) => `-${m.toLowerCase()}`) + '.svg';
  }
}
