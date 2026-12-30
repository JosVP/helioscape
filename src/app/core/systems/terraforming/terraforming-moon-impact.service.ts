import { Injectable, inject } from '@angular/core';
import type { EuropaImpactConfig, JovianExportSourceId, ResourceStore, TerraformingChoiceDefinition } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { LogisticsService } from '../logistics.service';
import { TerraformingEuropaEligibilityService } from './terraforming-europa-eligibility.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { EUROPA_REDIRECTION_COMPONENT_IDS, rollEuropaOceanCoverage, rollEuropaSolarDay } from './terraforming-europa';

@Injectable({ providedIn: 'root' })
export class TerraformingMoonImpactService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eligibility = inject(TerraformingEuropaEligibilityService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly logistics = inject(LogisticsService);

  commit(source: JovianExportSourceId): void {
    this.progression.ensurePlanetStateSeeded(this.gameState.gameYear());
    const tf = this.gameState.terraforming()['venus'];
    const choice = this.getChoice(source);
    if (!tf || tf.venusOpeningDecision !== null || !choice?.europaImpactConfig
      || this.eligibility.getImpactBlockers(choice).length > 0) return;
    if (!this.gameState.commitMoonImpactOrder(source,
      rollEuropaSolarDay(choice.europaImpactConfig.solarDayEarthDays),
      rollEuropaOceanCoverage(choice.europaImpactConfig.waterCoveragePercent),
      this.getCost(source) ?? undefined)) {
      console.error(`${source} impact commitment failed: mission state or funding changed.`);
    }
  }

  getCost(source: JovianExportSourceId): ResourceStore | null {
    return this.eligibility.getImpactCost(this.getChoice(source));
  }

  getBlockers(source: JovianExportSourceId): string[] {
    return this.eligibility.getImpactBlockers(this.getChoice(source));
  }

  getConfig(source: JovianExportSourceId): EuropaImpactConfig | null {
    return this.getChoice(source)?.europaImpactConfig ?? null;
  }

  isRedirectionOperational(source: JovianExportSourceId): boolean {
    return EUROPA_REDIRECTION_COMPONENT_IDS.every(id => this.logistics.isOperational(source, id));
  }

  private getChoice(source: JovianExportSourceId): TerraformingChoiceDefinition | undefined {
    return this.data.getTerraformingPlanet('venus').openingDecision?.choices
      .find(item => item.europaImpactConfig?.moonId === source);
  }
}
