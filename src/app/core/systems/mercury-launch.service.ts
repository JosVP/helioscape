import { Injectable, computed, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

@Injectable({ providedIn: 'root' })
export class MercuryLaunchService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  readonly operationalPadCount = computed(() =>
    this.gameState
      .mercuryBuildings()
      .filter((b) => b.buildingId === 'launch_pad' && b.status === 'operational').length,
  );

  readonly effectiveShippingThroughput = computed(() => {
    const launchPadDef = this.data.getMercuryBuilding('launch_pad');
    const throughputPerPad =
      launchPadDef?.effects
        .filter((effect) => effect.type === 'shipping_throughput_per_year')
        .reduce((sum, effect) => sum + (effect.amount ?? 0), 0) ?? 0;

    if (throughputPerPad <= 0) return 0;

    const padCount = this.operationalPadCount();
    if (padCount <= 0) return 0;

    const multiplier = this.gameState.effectiveDysonMultiplier();
    const power = this.gameState.mercuryLocalPower();
    const powerFactor = power.consumedGw > 0 ? Math.min(1, power.producedGw / power.consumedGw) : 1;

    return padCount * throughputPerPad * multiplier * powerFactor;
  });
}
