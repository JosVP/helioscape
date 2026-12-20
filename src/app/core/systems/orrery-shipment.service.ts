import { Injectable, computed, inject } from '@angular/core';
import type { ActiveOrreryShipmentDot, OrreryShipmentLaunchWindowState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from './dyson.service';
import { buildActiveShipmentDots, buildLaunchWindowStates } from './orrery-shipment-scheduler';
import { ORRERY_SHIPMENT_ORBITS } from './orrery-shipment-scheduling.config';

@Injectable()
export class OrreryShipmentService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly dyson = inject(DysonService);
  private readonly orbits = inject(ORRERY_SHIPMENT_ORBITS);

  readonly fusionTransportUnlockIds = computed<readonly string[]>(() =>
    this.data.getTransportUnlockNodeIds('fusion'));

  readonly activeShipmentDots = computed<readonly ActiveOrreryShipmentDot[]>(() =>
    buildActiveShipmentDots({
      gameYear: this.gameState.gameYear(),
      simulationMonthOfYear: this.gameState.simulationMonthOfYear(),
      completedTechs: this.gameState.completedTechs(),
      planetUnlocks: this.gameState.planetUnlocks(),
      terraforming: this.gameState.terraforming(),
      mercuryComponentDeliveries: this.gameState.mercuryComponentDeliveries(),
      colonization: this.gameState.colonization(),
      jovianExportNetworks: this.gameState.jovianExportNetworks(),
      venusNitrogenExportActivationYear: this.gameState.venusNitrogenExportActivationYear(),
    }, this.fusionTransportUnlockIds(), this.orbits,
    this.dyson.dysonProductionActive()));

  readonly launchWindows = computed<readonly OrreryShipmentLaunchWindowState[]>(() =>
    buildLaunchWindowStates(
      this.gameState.gameYear(),
      this.gameState.completedTechs(),
      this.fusionTransportUnlockIds(),
      this.orbits,
    ));
}
