import { InjectionToken, Injectable, computed, inject, isDevMode, signal } from '@angular/core';
import debugConfig from '../config/debug.config.json';

const DEBUG_STORAGE_KEY = 'helioscape.debug.enabled';

export interface DebugConfiguration {
  readonly enabled: boolean;
  readonly disableTerraformingStartingGate: boolean;
  readonly oneSecondTerraforming: boolean;
  readonly bypassTerraformingRequirements: boolean;
  readonly crashEuropa: boolean;
  readonly disableMercurySetup: boolean;
  readonly enableRightClick: boolean;
  readonly enableAllClicks: boolean;
  readonly unlimitedResources: boolean;
  readonly enableTimeControl: boolean;
  readonly instantResearch: boolean;
  readonly enableColonization: boolean;
  readonly researchLayoutEditor: boolean;
  readonly mercuryUnlocked: boolean;
  readonly mercuryBaseAvailable: boolean;
  readonly showMercuryGrid: boolean;
  readonly fullDysonSwarm: boolean;
}

const DEFAULT_DEBUG_CONFIG: DebugConfiguration = debugConfig;

export const DEBUG_CONFIG = new InjectionToken<DebugConfiguration>('DEBUG_CONFIG', {
  factory: () => DEFAULT_DEBUG_CONFIG,
});

export const DEBUG_MODE_AVAILABLE = new InjectionToken<boolean>('DEBUG_MODE_AVAILABLE', {
  factory: () => isDevMode(),
});

@Injectable({ providedIn: 'root' })
export class DebugService {
  private readonly config = inject(DEBUG_CONFIG);
  private readonly debugModeAvailable = inject(DEBUG_MODE_AVAILABLE);
  private readonly _debugOverlayEnabled = signal<boolean>(this.readInitialValue());

  readonly debuggingEnabled = computed(() => this.debugModeAvailable && this.config.enabled);
  readonly disableTerraformingStartingGate = computed(
    () => this.debuggingEnabled() && this.config.disableTerraformingStartingGate
  );
  readonly oneSecondTerraforming = computed(
    () => this.debuggingEnabled() && this.config.oneSecondTerraforming
  );
  readonly bypassTerraformingRequirements = computed(
    () => this.debuggingEnabled() && this.config.bypassTerraformingRequirements
  );
  readonly crashEuropa = computed(() => this.debuggingEnabled() && this.config.crashEuropa);
  readonly disableMercurySetup = computed(
    () => this.debuggingEnabled() && this.config.disableMercurySetup
  );
  readonly enableRightClick = computed(
    () => this.debuggingEnabled() && (this.config.enableRightClick || this.config.enableAllClicks)
  );
  readonly enableAllClicks = computed(
    () => this.debuggingEnabled() && this.config.enableAllClicks
  );
  readonly unlimitedResources = computed(
    () => this.debuggingEnabled() && this.config.unlimitedResources
  );
  readonly enableTimeControl = computed(
    () => this.debuggingEnabled() && this.config.enableTimeControl
  );
  readonly instantResearch = computed(() => this.debuggingEnabled() && this.config.instantResearch);
  readonly enableColonization = computed(
    () => this.debuggingEnabled() && this.config.enableColonization
  );
  readonly researchLayoutEditor = computed(
    () => this.debuggingEnabled() && this.config.researchLayoutEditor
  );
  readonly mercuryUnlocked = computed(
    () => this.debuggingEnabled() && this.config.mercuryUnlocked
  );
  readonly mercuryBaseAvailable = computed(
    () => this.debuggingEnabled() && this.config.mercuryBaseAvailable
  );
  readonly showMercuryGrid = computed(() => this.debuggingEnabled() && this.config.showMercuryGrid);
  readonly fullDysonSwarm = computed(() => this.debuggingEnabled() && this.config.fullDysonSwarm);
  readonly debugEnabled = computed(() => this.debuggingEnabled() && this._debugOverlayEnabled());

  setDebugEnabled(enabled: boolean): void {
    if (!this.debuggingEnabled()) return;
    this._debugOverlayEnabled.set(enabled);
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(DEBUG_STORAGE_KEY, enabled ? '1' : '0');
  }

  toggleDebugEnabled(): void {
    this.setDebugEnabled(!this._debugOverlayEnabled());
  }

  private readInitialValue(): boolean {
    if (typeof window === 'undefined') return false;
    const fromStorage = window.localStorage.getItem(DEBUG_STORAGE_KEY);
    if (fromStorage === '1') return true;
    if (fromStorage === '0') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }
}
