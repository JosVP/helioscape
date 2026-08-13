import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import type { ColonizationPlanetId, SettlementType } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationDebugControlsService } from '@app/core/systems/colonization-debug-controls.service';
import { ColonizationDebugService } from '@app/core/systems/colonization-debug.service';

@Component({
  selector: 'app-colonization-debug-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-debug-panel.component.html',
  styleUrl: './colonization-debug-panel.component.scss',
})
export class ColonizationDebugPanelComponent {
  readonly planetId = input.required<ColonizationPlanetId>();
  readonly controls = inject(ColonizationDebugControlsService);
  readonly gameState = inject(GameStateService);
  readonly uiState = inject(ColonizationUiStateService);
  private readonly debug = inject(ColonizationDebugService);
  private readonly data = inject(DataService);
  readonly status = signal('');

  readonly phases = computed(() => this.data.getTerraformingPlanet(this.planetId()).phases);
  readonly selectedSettlement = computed(() => {
    const id = this.uiState.selectedSettlementId();
    return id ? this.gameState.colonization()[this.planetId()].settlements[id] ?? null : null;
  });
  readonly inspection = computed(() => this.debug.inspect(this.planetId()));

  forceYear(value: number): void { this.report(this.controls.forceYear(value), 'Year forced.'); }
  forcePhase(value: string): void {
    this.report(this.controls.forcePhase(this.planetId(), value), 'Phase forced.');
  }
  grantSettlers(): void {
    this.report(this.controls.grantSettlers(this.planetId(), 100_000), '100,000 settlers granted.');
  }
  grantResources(): void { this.report(this.controls.grantResources(5000), 'Resources granted.'); }
  project(value: string): void {
    this.report(this.controls.selectProjection(value || null), 'Projection changed.');
  }
  setSettlement(population: number, type: string): void {
    const city = this.selectedSettlement();
    this.report(!!city && isSettlementType(type) &&
      this.controls.setSettlement(this.planetId(), city.id, population, type),
    'Settlement state changed.');
  }
  crossThreshold(): void {
    const city = this.selectedSettlement();
    this.report(!!city && this.controls.crossNextThreshold(this.planetId(), city.id),
      'Next threshold crossed.');
  }
  prepareVenus(path: 'wild' | 'europa_impact'): void {
    this.report(this.controls.prepareVenusPath(path, this.selectedSettlement()?.id ?? null),
      `${path === 'wild' ? 'Wild' : 'Europa'} transition scenario ready.`);
  }

  private report(success: boolean, message: string): void {
    this.status.set(success ? message : 'Debug action rejected.');
  }
}

function isSettlementType(value: string): value is SettlementType {
  return value === 'surface' || value === 'cloud' || value === 'marine' || value === 'terminator';
}
