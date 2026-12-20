import { Injectable, inject } from '@angular/core';
import type { PlanetVisualParams } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingActionTransitService } from './terraforming-action-transit.service';
import { TerraformingDebugTimingService } from './terraforming-debug-timing.service';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingJovianExportService } from './terraforming-jovian-export.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingPhaseEventService } from './terraforming-phase-event.service';
import { TerraformingProgressionService, TERRAFORMED_PLANETS } from './terraforming-progression.service';
import { TerraformingTransitService } from './terraforming-transit.service';
import { TerraformingVenusService } from './terraforming-venus.service';
import { TerraformingVisualService } from './terraforming-visual.service';

@Injectable({ providedIn: 'root' })
export class TerraformingYearService {
  private readonly gameState = inject(GameStateService);
  private readonly actionTransit = inject(TerraformingActionTransitService);
  private readonly debugTiming = inject(TerraformingDebugTimingService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly exports = inject(TerraformingJovianExportService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly events = inject(TerraformingPhaseEventService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly transit = inject(TerraformingTransitService);
  private readonly venus = inject(TerraformingVenusService);
  private readonly visuals = inject(TerraformingVisualService);

  processYear(year: number): void {
    this.venus.processDebugYear(year);
    this.progression.ensurePlanetStateSeeded(year);
    this.exports.processYear(year);
    for (const planetId of TERRAFORMED_PLANETS) this.actionTransit.process(planetId, year);
    for (const planetId of TERRAFORMED_PLANETS) {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf || !this.gameState.isPlanetUnlocked(planetId)) continue;
      if (planetId === 'venus' && tf.venusOpeningDecision === null) continue;
      const phaseData = this.lookup.getPhaseData(planetId, tf.currentPhaseId);
      if (!phaseData) continue;
      const phaseActive = this.lookup.isPhaseActive(tf, phaseData);
      if (!phaseActive && tf.pendingPhaseEvent) this.gameState.setPendingPhaseEvent(planetId, null);
      if (phaseActive) {
        this.environment.applyPhase(planetId, phaseData, tf, year);
        this.events.applyPendingDeadlineIfNeeded(planetId, year);
        if (phaseData.type !== 'bio_hook' && !this.debugTiming.usesRealTime(planetId, phaseData, tf)
          && this.progression.getPhaseProgress(planetId, year) >= 1) {
          this.progression.advancePhase(planetId, year);
          continue;
        }
      }
      const updatedTf = this.gameState.terraforming()[planetId];
      if (phaseActive && updatedTf && !updatedTf.pendingPhaseEvent) {
        this.events.rollPhaseEvent(planetId, year, this.progression.getPhaseProgress(planetId, year));
      }
      const params: Partial<PlanetVisualParams> | null = this.visuals.compute(planetId, year);
      if (params) this.gameState.updatePlanetVisualParams(planetId, params);
    }
    for (const planetId of TERRAFORMED_PLANETS) this.transit.processInTransitOrders(planetId, year);
    this.venus.checkCrossPlanetFlows(year);
  }
}
