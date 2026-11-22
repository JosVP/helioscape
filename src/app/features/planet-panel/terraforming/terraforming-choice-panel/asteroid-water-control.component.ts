import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { AsteroidWaterConfig } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';

export interface AsteroidWaterProjection {
  readonly committed: number;
  readonly inTransit: number;
  readonly nextArrivalYear: number;
  readonly remainingCap: number;
  readonly projectedOceanCoverage: number;
}

export function buildAsteroidWaterProjection(
  delivered: number,
  inTransit: number,
  currentYear: number,
  config: AsteroidWaterConfig,
): AsteroidWaterProjection {
  const committed = delivered + inTransit;
  const targetFraction = config.waterTargetKm3 > 0
    ? Math.min(1, committed / config.waterTargetKm3)
    : 0;
  return {
    committed,
    inTransit,
    nextArrivalYear: currentYear + config.transitYears,
    remainingCap: Math.max(0, config.waterCapKm3 - committed),
    projectedOceanCoverage: (config.waterCoveragePercentAtTarget ?? 0) * targetFraction,
  };
}

@Component({
  selector: 'app-asteroid-water-control',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './asteroid-water-control.component.html',
  styleUrl: './asteroid-water-control.component.scss',
})
export class AsteroidWaterControlComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraforming = inject(TerraformingService);

  readonly planetId = input.required<string>();
  readonly config = input.required<AsteroidWaterConfig>();

  readonly projection = computed(() => {
    const state = this.gameState.terraforming()[this.planetId()];
    const inTransit = state?.asteroidDeliveries.reduce(
      (total, delivery) => total + delivery.waterVolume, 0,
    ) ?? 0;
    return buildAsteroidWaterProjection(
      state?.waterLevelKm3 ?? 0,
      inTransit,
      this.gameState.gameYear(),
      this.config(),
    );
  });

  order(units: number): void {
    this.terraforming.orderAsteroidWater(this.planetId(), units);
  }

  effectiveUnits(units: number): number {
    return Math.min(units, this.projection().remainingCap);
  }

  cost(units: number): number {
    return this.effectiveUnits(units) * this.config().mineralCostPerUnit;
  }

  canOrder(units: number): boolean {
    return this.effectiveUnits(units) > 0 &&
      this.gameState.mercuryResources().rareMetals >= this.cost(units);
  }
}
