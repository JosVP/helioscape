import { Directive, computed, inject, signal } from '@angular/core';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import type { OrreryOverviewZoom } from '@app/features/orrery/orrery-overview-camera';

/** Shared shell selection presentation, separate from session persistence and input policy. */
@Directive()
export abstract class GameShellSelection {
  readonly gameState = inject(GameStateService);
  protected readonly eventBus = inject(EventBusService);
  private readonly moonSystem = inject(MoonSystemService);
  readonly selectedPlanetId = signal<string | null>(null);
  readonly focusedPlanetId = signal<string | null>(null);
  readonly isSunFocused = signal(false);
  readonly isSunPanelOpen = signal(false);
  readonly activeView = signal<'orrery' | 'mercury'>('orrery');
  readonly orreryZoom = signal<OrreryOverviewZoom>('inner');
  readonly isPlanetPanelOpen = computed(() => {
    if (this.activeView() !== 'orrery') return false;
    const selected = this.selectedPlanetId();
    return selected !== null && this.focusedPlanetId() === selected;
  });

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

  protected handlePlanetSelection(id: string): void {
    if (id === 'sun') {
      this.closePlanetPanel();
      this.activeView.set('orrery');
      this.isSunFocused.set(true);
      return;
    }
    this.closeSunPanel();
    const unlockState = this.gameState.getPlanetUnlockState(id);
    const isUnlocked = this.moonSystem.isMoon(id) || id === 'earth' || unlockState?.status === 'unlocked';
    if (!isUnlocked) {
      this.eventBus.lockedPlanetSelected$.next({
        planetId: id, status: unlockState?.status ?? 'locked', arrivalYear: unlockState?.arrivalYear,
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
}