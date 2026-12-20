import { Injectable, computed, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { getPreparedRegionScaleRead } from '@app/core/systems/colonization/colonization-region-scale-read';
import { getPreparedRegionScaleDisplay } from './colonization-region-scale-display';
import { ColonizationPanelStateService } from './colonization-panel-state.service';

@Injectable()
export class ColonizationPanelRegionScaleService {
  private readonly data = inject(DataService);
  private readonly state = inject(ColonizationPanelStateService);

  readonly display = computed(() => {
    const region = this.state.selectedRegion();
    const current = this.state.currentProjection();
    if (!region || current?.status !== 'available') return null;

    const planetId = this.state.planetId();
    const regionSize = this.data.getColonizationMockRegionSize(planetId, region.id);
    if (!regionSize) return null;

    const forecast = this.state.projectedProjection();
    return getPreparedRegionScaleDisplay(getPreparedRegionScaleRead({
      planetId,
      regionId: region.id,
      regionScale: {
        mapId: regionSize.read.mapId,
        regionSize,
        populationTuning: this.data.getColonizationPopulationTuning(),
      },
      currentHabitabilityStars: current.projection.habitabilityStars,
      forecastHabitabilityStars: forecast?.status === 'available'
        ? forecast.projection.habitabilityStars : null,
    }));
  });
}
