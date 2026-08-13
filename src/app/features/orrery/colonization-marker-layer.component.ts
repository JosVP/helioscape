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

  select(regionId: string): void {
    const planetId = this.uiState.activePlanetId();
    if (planetId) this.uiState.selectRegion(planetId, regionId);
  }
}
