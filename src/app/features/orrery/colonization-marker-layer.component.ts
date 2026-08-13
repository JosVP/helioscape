import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { ColonizationMarkerView } from './orrery-colonization-marker.model';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';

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
    const planetId = this.uiState.activePlanetId();
    if (!planetId) return;
    if (marker.settlementId) this.uiState.selectSettlement(planetId, marker.settlementId);
    else if (marker.regionId && planetId === 'venus' && this.uiState.selectedSettlementId()) {
      this.uiState.selectPlannedRegion(planetId, marker.regionId);
    } else if (marker.regionId) this.uiState.selectRegion(planetId, marker.regionId);
  }
}
