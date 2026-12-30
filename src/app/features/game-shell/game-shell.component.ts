import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, OnDestroy,
  OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameSessionService } from '@app/core/systems/game-session.service';
import { PlanetUnlockService } from '@app/core/systems/planet-unlock.service';
import { GameShellInputService } from './game-shell-input.service';
import { GameShellSelection } from './game-shell-selection';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { CultureEventCardComponent } from '@app/features/culture-events/culture-event-card/culture-event-card.component';
import { CultureEventToastComponent } from '@app/features/culture-events/culture-event-toast/culture-event-toast.component';
import { CultureEventBellComponent } from '@app/features/culture-events/culture-event-bell/culture-event-bell.component';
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

@Component({
  selector: 'app-game-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [GameSessionService, GameShellInputService],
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
    CultureEventBellComponent,
    TerraformingPhaseEventComponent,
    SunPanelComponent,
  ],
  templateUrl: './game-shell.component.html',
  styleUrl: './game-shell.component.scss',
})
export class GameShellComponent extends GameShellSelection implements OnInit, OnDestroy {
  readonly gameLoop = inject(GameLoopService);
  readonly session = inject(GameSessionService);
  readonly planetUnlock = inject(PlanetUnlockService);
  private readonly inputPolicy = inject(GameShellInputService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cultureEvents = inject(CultureEventService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isPauseMenuOpen = signal(false);
  readonly isResearchHubOpen = signal(false);
  readonly isDysonCoverageOpen = signal(false);
  readonly isNotificationsOpen = signal(false);
  readonly pendingResearchHubFocusNodeId = signal<string | null>(null);

  ngOnInit(): void {
    const slot = this.route.snapshot.queryParamMap.get('slot');
    void this.session.enter(slot);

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
    if (!(event instanceof KeyboardEvent) || event.defaultPrevented) return;
    event.preventDefault();
    if (this.isPauseMenuOpen()) return;

    if (this.isSunFocused()) {
      this.closeSunPanel();
      return;
    }

    if (this.cultureEvents.isDisplayingEvent()) {
      const action = this.cultureEvents.currentAction();
      if (action) this.cultureEvents.closeCurrentEvent(action);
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

  @HostListener('click')
  @HostListener('keydown')
  onFirstInteraction(): void {
    this.inputPolicy.onFirstInteraction();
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

}

