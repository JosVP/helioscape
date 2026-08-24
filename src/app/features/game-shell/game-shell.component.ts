import { ChangeDetectionStrategy, Component, computed, DestroyRef, HostListener, OnDestroy,
  OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettingsService } from '@app/core/services/settings.service';
import { GameStartupService } from '@app/core/systems/game-startup.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { CultureEventCardComponent } from '@app/features/culture-events/culture-event-card/culture-event-card.component';
import { CultureEventToastComponent } from '@app/features/culture-events/culture-event-toast/culture-event-toast.component';
import { HudComponent } from '@app/features/hud/hud.component';
import { PlanetsMenuComponent } from '@app/features/hud/planets-menu/planets-menu.component';
import { MercuryComponent } from '@app/features/mercury/mercury.component';
import { OrreryComponent } from '@app/features/orrery/orrery.component';
import { PauseMenuComponent } from '@app/features/pause-menu/pause-menu.component';
import { PlanetPanelComponent } from '@app/features/planet-panel/planet-panel.component';
import { ResearchHubComponent } from '@app/features/research-hub/research-hub.component';
import { ResourceBarComponent } from '@app/shared/components/resource-bar/resource-bar.component';
import { TerraformingPhaseEventComponent } from '@app/features/terraforming-phase-event/terraforming-phase-event.component';
import { SunPanelComponent } from '@app/features/sun-panel/sun-panel.component';
import type { OrreryOverviewZoom } from '@app/features/orrery/orrery-overview-camera';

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
    ResourceBarComponent,
    TerraformingPhaseEventComponent,
    SunPanelComponent,
  ],
  templateUrl: './game-shell.component.html',
  styleUrl: './game-shell.component.scss',
})
export class GameShellComponent implements OnInit, OnDestroy {
  readonly gameLoop = inject(GameLoopService);
  readonly gameState = inject(GameStateService);
  private readonly eventBus = inject(EventBusService);
  private readonly audioService = inject(AudioService);
  private readonly debug = inject(DebugService);
  private readonly settings = inject(SettingsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly startup = inject(GameStartupService);
  private readonly moonSystem = inject(MoonSystemService);
  private readonly cultureEvents = inject(CultureEventService);
  private readonly destroyRef = inject(DestroyRef);

  // UI state (transient — not persisted, not in GameStateService)

  readonly selectedPlanetId = signal<string | null>(null);
  readonly focusedPlanetId = signal<string | null>(null);
  readonly isSunFocused = signal(false);
  readonly isSunPanelOpen = signal(false);
  readonly isPlanetPanelOpen = computed(() => {
    if (this.activeView() !== 'orrery') return false;
    const selectedPlanetId = this.selectedPlanetId();
    return selectedPlanetId !== null && this.focusedPlanetId() === selectedPlanetId;
  });
  readonly isPauseMenuOpen = signal(false);
  readonly isResearchHubOpen = signal(false);
  readonly isDysonCoverageOpen = signal(false);
  readonly isNotificationsOpen = signal(false);
  readonly pendingResearchHubFocusNodeId = signal<string | null>(null);
  /** Controls which full-screen view is shown. Orrery is hidden (not destroyed) when Mercury is active. */
  readonly activeView = signal<'orrery' | 'mercury'>('orrery');
  readonly orreryZoom = signal<OrreryOverviewZoom>('inner');

  private audioInitialised = false;

  ngOnInit(): void {
    const slot = this.route.snapshot.queryParamMap.get('slot');
    void this.startup.enterGame(slot).then(() => this.gameLoop.start());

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

  /** Closes the top-most dismissible overlay before opening the pause menu. */
  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (!(event instanceof KeyboardEvent)) return;
    event.preventDefault();
    if (this.isPauseMenuOpen()) return;

    if (this.isSunFocused()) {
      this.closeSunPanel();
      return;
    }

    if (this.cultureEvents.isDisplayingEvent()) {
      this.cultureEvents.closeCurrentEvent();
      return;
    }

    if (this.isDysonCoverageOpen()) {
      this.isDysonCoverageOpen.set(false);
      return;
    }

    if (this.isResearchHubOpen()) {
      this.closeResearchHub();
      return;
    }

    if (this.isNotificationsOpen()) {
      this.isNotificationsOpen.set(false);
      return;
    }

    if (this.activeView() === 'mercury') {
      this.activeView.set('orrery');
      return;
    }

    this.openPauseMenu();
  }

  /** Prevent browser shortcuts, except debug-gated Ctrl+R refresh. */
  @HostListener('document:keydown', ['$event'])
  onBrowserShortcut(event: Event): void {
    if (!(event instanceof KeyboardEvent)) return;
    if (this.isDebugRefreshShortcut(event)) return;
    if (this.isBlockedBrowserShortcut(event)) event.preventDefault();
  }

  /** Treat secondary clicks as primary clicks while suppressing the browser context menu. */
  @HostListener('document:contextmenu', ['$event'])
  onContextMenu(event: Event): void {
    if (!(event instanceof MouseEvent)) return;
    if (this.debug.enableRightClick()) return;
    event.preventDefault();
    event.stopPropagation();
    event.target?.dispatchEvent(new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      clientX: event.clientX,
      clientY: event.clientY,
    }));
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
    this.settings.syncAudioVolumes();
    this.audioService.playMusic('space_ambient');
  }

  closePlanetPanel(): void {
    this.focusedPlanetId.set(null);
    this.selectedPlanetId.set(null);
  }

  closeSunPanel(): void {
    this.isSunFocused.set(false);
    this.isSunPanelOpen.set(false);
  }

  onOrreryFocusChanged(bodyId: string | null): void {
    if (bodyId === 'sun') {
      this.isSunPanelOpen.set(true);
      return;
    }
    this.isSunPanelOpen.set(false);
    this.focusedPlanetId.set(bodyId);
  }

  setOrreryZoom(zoom: OrreryOverviewZoom): void {
    this.orreryZoom.set(zoom);
    this.closePlanetPanel();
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
    if (id === 'sun') {
      this.closePlanetPanel();
      this.activeView.set('orrery');
      this.isSunFocused.set(true);
      return;
    }
    this.closeSunPanel();
    const unlockState = this.gameState.getPlanetUnlockState(id);
    const isMoon = this.moonSystem.isMoon(id);
    const isUnlocked = isMoon || id === 'earth' || unlockState?.status === 'unlocked';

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
      this.focusedPlanetId.set(null);
      this.selectedPlanetId.set(null);
    } else {
      if (this.activeView() === 'orrery' && this.selectedPlanetId() === id) return;
      this.activeView.set('orrery');
      this.focusedPlanetId.set(null);
      this.selectedPlanetId.set(id);
    }
  }

  private isBlockedBrowserShortcut(event: KeyboardEvent): boolean {
    if (event.key === 'F5') return true;
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return true;
    return event.ctrlKey || event.metaKey;
  }

  private isDebugRefreshShortcut(event: KeyboardEvent): boolean {
    return this.debug.enableRightClick()
      && event.ctrlKey
      && !event.altKey
      && !event.metaKey
      && event.key.toLowerCase() === 'r';
  }
}

