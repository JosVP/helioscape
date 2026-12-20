import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { isOuterResearchOutpostPlanetId } from '@app/core/models/colonization-outpost-world';

@Component({
  selector: 'app-colonization-marker-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-marker-layer.component.html',
  styleUrl: './colonization-marker-layer.component.scss',
})
export class ColonizationMarkerLayerComponent {
  private readonly uiState = inject(ColonizationUiStateService);
  readonly markers = input.required<readonly ColonizationMarkerView[]>();

  select(marker: ColonizationMarkerView): void {
    if (marker.kind === 'research-outpost' && marker.planetId && marker.settlementId
      && isOuterResearchOutpostPlanetId(marker.planetId)) {
      this.uiState.selectOuterResearchOutpost(marker.planetId, marker.settlementId);
      return;
    }
    const planetId = this.uiState.activePlanetId();
    if (!planetId) return;
    if (marker.settlementId) this.uiState.selectSettlement(planetId, marker.settlementId);
    else if (marker.regionId) this.uiState.selectGlobeRegion(planetId, marker.regionId);
  }
}
