import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DysonCoverageService } from '@app/core/systems/dyson-coverage.service';
import { KardashevProgressComponent } from './kardashev-progress/kardashev-progress.component';
import { formatHumanNumber } from './dyson-number-format';

@Component({
  selector: 'app-dyson-coverage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, KardashevProgressComponent],
  templateUrl: './dyson-coverage.component.html',
  styleUrl: './dyson-coverage.component.scss',
})
export class DysonCoverageComponent {
  readonly dashboard = inject(DysonCoverageService);
  readonly isOpen = input(false);
  readonly openChanged = output<boolean>();
  readonly compactCoverage = computed(() => this.dashboard.coveragePercent().toFixed(2));
  readonly outputDisplay = computed(() => formatHumanNumber(this.dashboard.totalOutputWatts()));
  readonly growthDisplay = computed(() => formatHumanNumber(this.dashboard.panelGrowthPerYear()));
  readonly visibleAllocationRows = computed(() =>
    this.dashboard.allocationRows().filter((row) => row.panelCount > 0));
  readonly showComposition = computed(() => this.dashboard.composition().basic < 100);

  open(): void {
    this.openChanged.emit(true);
  }

  close(): void {
    this.openChanged.emit(false);
  }

  formatPanels(value: number): string {
    return formatHumanNumber(value);
  }
}
