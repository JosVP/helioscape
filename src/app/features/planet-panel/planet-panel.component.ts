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
import { PlanetLogisticsComponent } from './logistics/planet-logistics.component';
import { PlanetProjectComponent } from './project/planet-project.component';
import { RadialPlanetLabelComponent } from './radial-planet-label/radial-planet-label.component';
import { PlanetTelemetryComponent } from './telemetry/planet-telemetry.component';
import { TerraformingPanelComponent } from './terraforming/terraforming-panel.component';
import { BioPhaseComponent } from './bio-phase/bio-phase.component';
import { MoonOverviewComponent } from './moon/moon-overview.component';
import { ColonizationPanelComponent } from './colonization/colonization-panel.component';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import type { ColonizationPlanetId } from '@app/core/models';
import type { ColonizationPanelPreparation } from './colonization/colonization-preparation.model';

export type PlanetPanelTab = 'overview' | 'terraforming' | 'logistics' | 'colonization';

@Component({
  selector: 'app-planet-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PlanetOverviewComponent,
    PlanetLogisticsComponent,
    PlanetProjectComponent,
    PlanetTelemetryComponent,
    RadialPlanetLabelComponent,
    TerraformingPanelComponent,
    BioPhaseComponent,
    MoonOverviewComponent,
    ColonizationPanelComponent,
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
  private readonly colonizationUi = inject(ColonizationUiStateService);

  // ---------------------------------------------------------------------------
  // Inputs / outputs
  // ---------------------------------------------------------------------------

  readonly planetId = input<string | null>(null);
  readonly contentVisible = input(false);
  readonly colonizationPreparation = input<ColonizationPanelPreparation | null>(null);
  readonly closed = output<void>();

  // ---------------------------------------------------------------------------
  // Local UI state
  // ---------------------------------------------------------------------------

  readonly programmeModalOpen = signal(false);
  readonly selectedTab = signal<PlanetPanelTab>('overview');
  readonly telemetryMode = computed(() => {
    const tab = this.selectedTab();
    return tab === 'logistics' || tab === 'colonization' ? null : tab;
  });

  // ---------------------------------------------------------------------------
  // Derived signals
  // ---------------------------------------------------------------------------

  readonly isOpen = computed(() => this.planetId() !== null && this.contentVisible());

  /** Runtime state for the current planet; null if locked or no selection. */
  readonly planet = computed(() => {
    const id = this.planetId();
    return id ? (this.gameState.planets()[id] ?? null) : null;
  });

  readonly moonData = computed(() => {
    const id = this.planetId();
    return id ? (this.data.getMoonData(id) ?? null) : null;
  });

  readonly isMoon = computed(() => this.moonData() !== null);
  readonly hasFullPlanetDossier = computed(() =>
    !this.isMoon() && ['earth', 'mars', 'venus'].includes(this.planetId() ?? ''));

  /** True when a planetId is set but no runtime state exists yet (planet is locked). */
  readonly isLocked = computed(() =>
    this.planetId() !== null && !this.isMoon() && this.planet() === null);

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
  readonly colonizationPlanetId = computed<ColonizationPlanetId | null>(() => {
    const id = this.planetId();
    return id === 'mars' || id === 'venus' ? id : null;
  });
  readonly bodyName = computed(() =>
    this.moonData()?.displayName ?? this.planetData()?.displayName ?? this.planetId() ?? '');
  readonly bodySubtitle = computed(() =>
    this.moonData()?.subtitle ?? this.planetData()?.dossier?.subtitle ?? '');
  readonly bodyDesignation = computed(() =>
    this.moonData()?.systemDesignation ?? this.planetData()?.dossier?.systemDesignation ?? '');
  readonly heroArtworkPath = computed(() => {
    const id = this.planetId();
    return id ? `/assets/ai/svg/terraforming/heroes/${id}.svg` : '';
  });

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  constructor() {
    effect(() => {
      this.planetId();
      untracked(() => {
        this.programmeModalOpen.set(false);
        this.selectedTab.set('overview');
      });
    });
    effect(() => {
      const planetId = this.colonizationPlanetId();
      const tab = this.selectedTab();
      const revision = this.gameState.timelineRevision();
      untracked(() => {
        this.colonizationUi.syncTimeline(revision);
        if (planetId && tab === 'colonization') this.colonizationUi.activate(planetId);
        else this.colonizationUi.deactivate();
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

  selectTab(tab: PlanetPanelTab): void {
    this.selectedTab.set(tab);
  }

}
