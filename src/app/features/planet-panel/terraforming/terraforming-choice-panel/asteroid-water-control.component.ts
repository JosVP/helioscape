import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { AsteroidWaterConfig, NumericRange } from '@app/core/models';
import type { ControlledWaterState } from '@app/core/models/terraforming-state.model';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { availableControlledWaterCaps } from '@app/core/systems/terraforming/terraforming-controlled-water';
import { DataService } from '@app/core/services/data.service';
import { controlledWaterSiteBlocker } from '@app/core/systems/terraforming/controlled-water-site-safety';

export interface AsteroidWaterProjection {
  readonly committed: number;
  readonly inTransit: number;
  readonly nextArrivalYear: number;
  readonly remainingCap: number;
  readonly projectedOceanCoverage: number;
  readonly capPercent: number | null;
  readonly availableCapRange: Readonly<NumericRange> | null;
}

export function buildAsteroidWaterProjection(
  delivered: number,
  inTransit: number,
  currentYear: number,
  config: AsteroidWaterConfig,
  water: ControlledWaterState | null,
  currentCoverage: number,
): AsteroidWaterProjection {
  const committed = delivered - (water?.initialVolumeKm3 ?? delivered) + inTransit;
  const targetVolume = water?.targetVolumeKm3 ?? config.waterTargetKm3;
  const availableCapRange = water ? null : availableControlledWaterCaps(config, currentCoverage);
  const targetFraction = targetVolume > 0
    ? Math.min(1, committed / targetVolume)
    : 0;
  return {
    committed,
    inTransit,
    nextArrivalYear: currentYear + config.transitYears,
    remainingCap: water || availableCapRange ? Math.max(0, targetVolume - committed) : 0,
    projectedOceanCoverage: water
      ? Math.floor(water.initialCoveragePercent + (water.capPercent - water.initialCoveragePercent) * targetFraction)
      : Math.floor(currentCoverage),
    capPercent: water?.capPercent ?? null,
    availableCapRange,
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
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();
  readonly config = input.required<AsteroidWaterConfig>();
  readonly waterBlocker = computed(() =>
    controlledWaterSiteBlocker(this.data, this.gameState.colonization(), this.planetId()));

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
      state?.controlledWater ?? null,
      this.gameState.planets()[this.planetId()]?.waterCoveragePercent ?? 0,
    );
  });

  order(units: number): void {
    this.terraforming.orderAsteroidWater(this.planetId(), units);
  }

  effectiveUnits(units: number): number {
    return Math.min(units, this.projection().remainingCap);
  }

  cost(units: number): number {
    return this.gameState.quoteMercuryPayment({
      rareMetals: this.effectiveUnits(units) * this.config().mineralCostPerUnit,
    }).rareMetals;
  }

  canOrder(units: number): boolean {
    return !this.waterBlocker() && this.effectiveUnits(units) > 0 &&
      this.gameState.mercuryAvailableResources().rareMetals >= this.cost(units);
  }
}
