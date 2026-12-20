import { Injectable, inject } from '@angular/core';
import type {
  ColonizationPlanetId, ColonizationProjectionTimeline, PhasePathVariant,
  RegionProjectionLookup,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { buildProjectionTimeline, lookupRegionProjection } from './colonization/colonization-projection';
import { TerraformingLookupService } from './terraforming/terraforming-lookup.service';

@Injectable({ providedIn: 'root' })
export class ColonizationProjectionService {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly terraformingLookup = inject(TerraformingLookupService);

  getActiveVariant(planetId: ColonizationPlanetId): PhasePathVariant {
    const state = this.gameState.terraforming()[planetId];
    return state ? this.terraformingLookup.resolveVariant(state) : 'default';
  }

  getTimeline(planetId: ColonizationPlanetId): ColonizationProjectionTimeline {
    const state = this.gameState.terraforming()[planetId];
    const variant = this.getActiveVariant(planetId);
    const phases = this.terraformingLookup.getPhasesForVariant(planetId, variant);
    return buildProjectionTimeline(this.data.getColonizationPlanet(planetId), phases,
      state?.currentPhaseId ?? null, variant);
  }

  lookup(planetId: ColonizationPlanetId, regionId: string,
    selectedPhaseId: string | null): RegionProjectionLookup {
    const state = this.gameState.terraforming()[planetId];
    const variant = this.getActiveVariant(planetId);
    const phaseId = selectedPhaseId ?? state?.currentPhaseId ?? null;
    const phase = phaseId ? this.terraformingLookup.getPhaseData(planetId, phaseId) : null;
    const region = this.data.getColonizationRegion(planetId, regionId);
    if (!region) return { status: 'unavailable', phaseId, phaseLabel: phase?.name ?? null,
      pathVariant: variant, isProjected: selectedPhaseId !== null,
      reason: 'region_projection_unavailable' };
    return lookupRegionProjection(region, { phase, phaseId, activeVariant: variant,
      activeChoiceIds: state?.activeChoiceIds ?? [],
      isProjected: selectedPhaseId !== null }, {
      map: this.data.getColonizationPocGeography(planetId), terraforming: state,
      coveragePercent: this.gameState.planets()[planetId]?.waterCoveragePercent ?? 0,
      impactComplete: planetId === 'venus' && this.gameState.europaState().impacted,
    });
  }
}
