import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { PlanetOverviewComponent } from './overview/overview.component';
import { PlanetProjectComponent } from './project/planet-project.component';
import { RadialPlanetLabelComponent } from './radial-planet-label/radial-planet-label.component';
import { PlanetTelemetryComponent } from './telemetry/planet-telemetry.component';
import { TerraformingPanelComponent } from './terraforming/terraforming-panel.component';

@Component({
  selector: 'app-planet-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PlanetOverviewComponent,
    PlanetProjectComponent,
    PlanetTelemetryComponent,
    RadialPlanetLabelComponent,
    TerraformingPanelComponent,
  ],
  host: {
    '[class.is-open]': 'isOpen()',
  },
  templateUrl: './planet-panel.component.html',
  styleUrl: './planet-panel.component.scss',
})
export class PlanetPanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  // ---------------------------------------------------------------------------
  // Inputs / outputs
  // ---------------------------------------------------------------------------

  readonly planetId = input<string | null>(null);
  readonly contentVisible = input(false);
  readonly closed = output<void>();

  // ---------------------------------------------------------------------------
  // Local UI state
  // ---------------------------------------------------------------------------

  readonly programmeModalOpen = signal(false);

  // ---------------------------------------------------------------------------
  // Derived signals
  // ---------------------------------------------------------------------------

  readonly isOpen = computed(() => this.planetId() !== null && this.contentVisible());

  /** Runtime state for the current planet; null if locked or no selection. */
  readonly planet = computed(() => {
    const id = this.planetId();
    return id ? (this.gameState.planets()[id] ?? null) : null;
  });

  /** True when a planetId is set but no runtime state exists yet (planet is locked). */
  readonly isLocked = computed(() => this.planetId() !== null && this.planet() === null);

  /** Static data for the current planet; null when nothing is selected. */
  readonly planetData = computed(() => {
    const id = this.planetId();
    if (!id) return null;
    try {
      return this.data.getPlanet(id);
    } catch {
      return null;
    }
  });

  readonly hasTerraforming = computed(() => ['mars', 'venus'].includes(this.planetId() ?? ''));
  readonly heroArtworkPath = computed(() => {
    const id = this.planetId();
    return id ? `/assets/svg/terraforming/heroes/${id}.svg` : '';
  });

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  constructor() {
    effect(() => {
      this.planetId();
      untracked(() => {
        this.programmeModalOpen.set(false);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Template helpers
  // ---------------------------------------------------------------------------

  close(): void {
    this.closed.emit();
  }

  openProgrammeModal(): void {
    if (this.hasTerraforming()) this.programmeModalOpen.set(true);
  }

  closeProgrammeModal(): void {
    this.programmeModalOpen.set(false);
  }

}
