import { TitleCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { remainingControlledWater } from '@app/core/services/game-state/controlled-water-state.facade';
import { controlledWaterSiteBlocker } from '@app/core/systems/terraforming/controlled-water-site-safety';

@Component({
  selector: 'app-controlled-water-status',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TitleCasePipe],
  templateUrl: './controlled-water-status.component.html',
  styleUrl: './controlled-water-status.component.scss',
})
export class ControlledWaterStatusComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  readonly planetId = input.required<string>();

  readonly status = computed(() => {
    const planetId = this.planetId();
    const terraforming = this.gameState.terraforming()[planetId];
    const deliveries = terraforming?.asteroidDeliveries ?? [];
    const canReceiveExport = !!terraforming?.controlledWater && remainingControlledWater(
      terraforming.waterLevelKm3, terraforming.controlledWater, deliveries) > 0;
    const networks = Object.values(this.gameState.jovianExportNetworks()).filter(network =>
      canReceiveExport && network.destination === planetId
      && network.activationYear !== null && network.deliveryProgress < 1);
    if (deliveries.length === 0 && networks.length === 0) return null;
    const blocker = controlledWaterSiteBlocker(this.data, this.gameState.colonization(), planetId);
    if (!blocker) return null;
    const year = this.gameState.gameYear();
    return {
      blocker,
      held: deliveries.filter(delivery => delivery.arrivalYear <= year)
        .reduce((sum, delivery) => sum + delivery.waterVolume, 0),
      inTransit: deliveries.filter(delivery => delivery.arrivalYear > year)
        .reduce((sum, delivery) => sum + delivery.waterVolume, 0),
      networks,
    };
  });
}
