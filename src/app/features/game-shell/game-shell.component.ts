import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AudioService } from '@app/core/services/audio.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { PlanetUnlockService } from '@app/core/systems/planet-unlock.service';
import { ResearchArcService } from '@app/core/systems/research-arc.service';
import { DebugResourceService } from '@app/core/systems/debug-resource.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { CultureEventCardComponent } from '@app/features/culture-events/culture-event-card/culture-event-card.component';
import { CultureEventToastComponent } from '@app/features/culture-events/culture-event-toast/culture-event-toast.component';
import { HudComponent } from '@app/features/hud/hud.component';
import { PlanetsMenuComponent } from '@app/features/hud/planets-menu/planets-menu.component';
import { MercuryComponent } from '@app/features/mercury/mercury.component';
import { OrreryComponent } from '@app/features/orrery/orrery.component';
import { PauseMenuComponent } from '@app/features/pause-menu/pause-menu.component';
import { PlanetPanelComponent } from '@app/features/planet-panel/planet-panel.component';
import { ResearchHubComponent } from '@app/features/research-hub/research-hub.component';
import { ResourcePowerBarComponent } from '@app/shared/components/resource-power-bar/resource-power-bar.component';
import { TerraformingPhaseEventComponent } from '@app/features/terraforming-phase-event/terraforming-phase-event.component';

@Component({
  selector: 'app-game-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HudComponent,
    PlanetsMenuComponent,
    OrreryComponent,
    MercuryComponent,
    PlanetPanelComponent,
    CultureEventCardComponent,
    CultureEventToastComponent,
    PauseMenuComponent,
    ResearchHubComponent,
    ResourcePowerBarComponent,
    TerraformingPhaseEventComponent,
  ],
  templateUrl: './game-shell.component.html',
  styleUrl: './game-shell.component.scss',
})
export class GameShellComponent implements OnInit, OnDestroy {
  private readonly gameLoop = inject(GameLoopService);
  // Injected for child-service dependencies and future direct reads (e.g. isPaused signal).
  readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly audioService = inject(AudioService);
  private readonly router = inject(Router);
  private readonly planetUnlockService = inject(PlanetUnlockService);
  private readonly researchArcService = inject(ResearchArcService);
  private readonly debugResourceService = inject(DebugResourceService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly destroyRef = inject(DestroyRef);

  // ---------------------------------------------------------------------------
  // UI state (transient — not persisted, not in GameStateService)
  // ---------------------------------------------------------------------------

  readonly selectedPlanetId = signal<string | null>(null);
  readonly isPauseMenuOpen = signal(false);
  readonly isResearchHubOpen = signal(false);
  readonly pendingResearchHubFocusNodeId = signal<string | null>(null);
  /** Controls which full-screen view is shown. Orrery is hidden (not destroyed) when Mercury is active. */
  readonly activeView = signal<'orrery' | 'mercury'>('orrery');

  private audioInitialised = false;

  ngOnInit(): void {
    this.gameState.ensureInitialised();
    void this.planetUnlockService;
    void this.researchArcService;
    void this.debugResourceService;
    void this.terraformingService;
    this.gameLoop.start();

    this.eventBus.planetSelected$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => this.handlePlanetSelection(id));

    this.eventBus.researchHubRequested$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.openResearchHub(null));

    this.eventBus.researchHubFocusRequested$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ nodeId }) => this.openResearchHub(nodeId ?? null));
  }

  ngOnDestroy(): void {
    this.gameLoop.stop();
  }

  /** Toggle the authoritative pause menu on Escape. */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.togglePauseMenu();
  }

  /**
   * Initialise the AudioContext on the first user interaction anywhere in the shell.
   * Browsers and Tauri's webview block audio until after the first interaction.
   * This handler fires for both clicks and keydowns (including Escape) — audio init
   * runs before the escape handler and is a no-op on subsequent calls.
   */
  @HostListener('click')
  @HostListener('keydown')
  onFirstInteraction(): void {
    if (this.audioInitialised) return;
    this.audioInitialised = true;
    this.audioService.initialise();
  }

  // ---------------------------------------------------------------------------
  // Template helpers
  // ---------------------------------------------------------------------------

  closePlanetPanel(): void {
    this.selectedPlanetId.set(null);
  }

  openPauseMenu(): void {
    if (this.isPauseMenuOpen()) return;
    this.gameLoop.pause();
    this.isPauseMenuOpen.set(true);
  }

  closePauseMenu(options: { resume?: boolean } = {}): void {
    const shouldResume = options.resume ?? true;
    this.isPauseMenuOpen.set(false);
    if (shouldResume) {
      this.gameLoop.resume();
    }
  }

  togglePauseMenu(): void {
    if (this.isPauseMenuOpen()) {
      this.closePauseMenu();
    } else {
      this.openPauseMenu();
    }
  }

  returnToTitle(): void {
    this.closePauseMenu({ resume: false });
    void this.router.navigate(['/']);
  }

  handlePauseLoadCompleted(): void {
    this.gameLoop.pause();
    this.isPauseMenuOpen.set(true);
  }

  closeResearchHub(): void {
    this.isResearchHubOpen.set(false);
    this.pendingResearchHubFocusNodeId.set(null);
  }

  onResearchHubFocusHandled(): void {
    this.pendingResearchHubFocusNodeId.set(null);
  }

  private openResearchHub(nodeId: string | null): void {
    this.pendingResearchHubFocusNodeId.set(nodeId);
    this.isResearchHubOpen.set(true);
  }

  private handlePlanetSelection(id: string): void {
    const unlockState = this.gameState.getPlanetUnlockState(id);
    const isUnlocked = id === 'earth' || unlockState?.status === 'unlocked';

    if (!isUnlocked) {
      this.eventBus.lockedPlanetSelected$.next({
        planetId: id,
        status: unlockState?.status ?? 'locked',
        arrivalYear: unlockState?.arrivalYear,
      });
      return;
    }

    if (id === 'mercury') {
      this.activeView.set('mercury');
      this.selectedPlanetId.set(null);
    } else {
      this.activeView.set('orrery');
      this.selectedPlanetId.set(id);
    }
  }
}

