import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { DysonCoverageService } from '@app/core/systems/dyson-coverage.service';
import { DysonService } from '@app/core/systems/dyson.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { formatHumanNumber } from '@app/features/hud/dyson-coverage/dyson-number-format';

@Component({
  selector: 'app-sun-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './sun-panel.component.html',
  styleUrl: './sun-panel.component.scss',
})
export class SunPanelComponent {
  readonly gameState = inject(GameStateService);
  readonly dashboard = inject(DysonCoverageService);
  readonly dyson = inject(DysonService);
  readonly closed = output<void>();
  readonly outputWatts = computed(() => formatHumanNumber(this.dashboard.totalOutputWatts()));
  readonly installedPanels = computed(() => formatHumanNumber(this.gameState.dysonPanelCount()));
  readonly launchRate = computed(() => formatHumanNumber(this.dyson.dysonPanelsLaunchedPerYear()));
  readonly allocations = computed(() => this.dashboard.allocationRows()
    .filter((row) => row.id !== 'swarm_growth' && row.panelCount > 0));

  close(): void {
    this.closed.emit();
  }
}
