import { Injectable, inject } from '@angular/core';
import type {
  JovianExportConfig, JovianExportSourceId, JovianMoonDestinationId,
  TerraformingChoiceDefinition, TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';

const EXPORT_SOURCES: readonly JovianExportSourceId[] = ['ganymede', 'callisto'];
const EXPORT_DESTINATIONS: readonly TerraformingPlanetId[] = ['mars', 'venus'];

@Injectable({ providedIn: 'root' })
export class TerraformingJovianExportService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  activate(choice: TerraformingChoiceDefinition, year: number): void {
    const config = choice.jovianExportConfig;
    if (!config) return;
    this.gameState.activateJovianExportNetwork(
      config.source, config.destination, year, config.extractionRate);
  }

  processYear(year: number): void {
    const networks = this.gameState.jovianExportNetworks();
    for (const source of EXPORT_SOURCES) {
      const network = networks[source];
      if (network.destination === null || network.activationYear === null) continue;
      const config = this.findConfig(source, network.destination);
      if (!config) continue;
      const elapsedYears = Math.max(0, year - network.activationYear);
      const deliveredWater = Math.min(
        config.requiredWaterTarget,
        elapsedYears * network.extractionRate,
      );
      const delivery = deliveredWater - network.deliveredWater;
      if (delivery <= 0) continue;
      this.gameState.applyJovianExportDelivery(network.destination, delivery);
      this.gameState.progressJovianExportNetwork(
        source,
        deliveredWater,
        deliveredWater / config.requiredWaterTarget,
      );
    }
  }

  private findConfig(
    source: JovianExportSourceId,
    destination: JovianMoonDestinationId,
  ): JovianExportConfig | null {
    for (const planetId of EXPORT_DESTINATIONS) {
      const phases = this.data.getTerraformingPlanet(planetId).phases;
      for (const phase of phases) {
        const config = phase.choices.find((choice) =>
          choice.jovianExportConfig?.source === source &&
          choice.jovianExportConfig.destination === destination)?.jovianExportConfig;
        if (config) return config;
      }
    }
    return null;
  }
}
