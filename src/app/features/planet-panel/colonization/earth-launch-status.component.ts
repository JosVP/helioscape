import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { ColonizationPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getEarthSettlerLaunchCountdownYears } from '@app/core/systems/colonization/earth-settler-transit-schedule';

@Component({
  selector: 'app-earth-launch-status',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './earth-launch-status.component.html',
  styleUrl: './earth-launch-status.component.scss',
})
export class EarthLaunchStatusComponent {
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);

  readonly planetId = input.required<ColonizationPlanetId>();
  readonly status = computed(() => {
    const planet = this.gameState.colonization()[this.planetId()];
    const fusionReady = this.data.getTransportUnlockNodeIds('fusion')
      .some((techId) => this.gameState.completedTechs().includes(techId));
    if (!planet.isUnlocked || fusionReady) return null;
    const year = this.gameState.gameYear();
    const countdown = getEarthSettlerLaunchCountdownYears(this.planetId(), year);
    return `Next launch from Earth in ${countdown} years`;
  });
}