import { Injectable, inject } from '@angular/core';
import type {
  JovianExportConfig, JovianExportSourceId, JovianMoonDestinationId,
  TerraformingChoiceDefinition, TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { remainingControlledWater } from '@app/core/services/game-state/controlled-water-state.facade';
import { controlledWaterSiteBlocker } from './controlled-water-site-safety';

const EXPORT_SOURCES: readonly JovianExportSourceId[] = ['europa', 'ganymede', 'callisto'];
const EXPORT_DESTINATIONS: readonly TerraformingPlanetId[] = ['mars', 'venus'];

@Injectable({ providedIn: 'root' })
export class TerraformingJovianExportService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  activate(choice: TerraformingChoiceDefinition, year: number): void {
    const config = choice.jovianExportConfig;
    if (!config) return;
    if (this.gameState.activateJovianExportNetwork(
      config.source, config.destination, year, config.extractionRate) === false) {
      throw new Error(`Unable to activate ${config.source} water export to ${config.destination}`);
    }
  }

  processYear(year: number): void {
    const networks = this.gameState.jovianExportNetworks();
    for (const source of EXPORT_SOURCES) {
      const network = networks[source];
      if (network.destination === null || network.activationYear === null) continue;
      const config = this.findConfig(source, network.destination);
      if (!config) continue;
      const tf = this.gameState.terraforming()[network.destination];
      if (!tf?.controlledWater) throw new Error(`Missing water cap for ${network.destination} export`);
      if (controlledWaterSiteBlocker(this.data, this.gameState.colonization(), network.destination)) continue;
      const elapsedYears = Math.max(0, year - network.activationYear);
      const deliveredWater = Math.min(
        config.requiredWaterTarget,
        elapsedYears * network.extractionRate,
      );
      const delivery = Math.min(deliveredWater - network.deliveredWater,
        remainingControlledWater(tf.waterLevelKm3, tf.controlledWater, tf.asteroidDeliveries));
      if (delivery <= 0) continue;
      if (!this.gameState.deliverControlledWater(network.destination, delivery)) {
        throw new Error(`Unable to deliver ${source} water to ${network.destination}`);
      }
      this.gameState.progressJovianExportNetwork(
        source,
        network.deliveredWater + delivery,
        (network.deliveredWater + delivery) / config.requiredWaterTarget,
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
