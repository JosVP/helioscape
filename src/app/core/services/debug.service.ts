import { InjectionToken, Injectable, computed, inject, isDevMode, signal } from '@angular/core';
import debugConfig from '../config/debug.config.json';

const DEBUG_STORAGE_KEY = 'helioscape.debug.enabled';

export interface DebugConfiguration {
  readonly enabled: boolean;
  readonly enableTerraforming: boolean;
  readonly crashEuropa: boolean;
  readonly mercurySkipSetup: boolean;
  readonly enableRightClick: boolean;
  readonly mercuryUnlimitedResources: boolean;
  readonly enableTimeControl: boolean;
  readonly researchHubInstantResearch: boolean;
  readonly enableColonization: boolean;
  readonly researchHubLayoutEditor: boolean;
  readonly mercuryGridBuilder: boolean;
  readonly mercuryUnlocked: boolean;
  readonly mercuryBaseAvailable: boolean;
  readonly mercuryShowGrid: boolean;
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
  readonly enableTerraforming = computed(
    () => this.debuggingEnabled() && this.config.enableTerraforming
  );
  readonly crashEuropa = computed(() => this.debuggingEnabled() && this.config.crashEuropa);
  readonly mercurySkipSetup = computed(
    () => this.debuggingEnabled() && this.config.mercurySkipSetup
  );
  readonly enableRightClick = computed(
    () => this.debuggingEnabled() && this.config.enableRightClick
  );
  readonly mercuryUnlimitedResources = computed(
    () => this.debuggingEnabled() && this.config.mercuryUnlimitedResources
  );
  readonly enableTimeControl = computed(
    () => this.debuggingEnabled() && this.config.enableTimeControl
  );
  readonly researchHubInstantResearch = computed(() => this.debuggingEnabled() && this.config.researchHubInstantResearch);
  readonly enableColonization = computed(
    () => this.debuggingEnabled() && this.config.enableColonization
  );
  readonly researchHubLayoutEditor = computed(
    () => this.debuggingEnabled() && this.config.researchHubLayoutEditor
  );
  readonly mercuryGridBuilder = computed(
    () => this.debuggingEnabled() && this.config.mercuryGridBuilder
  );
  readonly mercuryUnlocked = computed(() => this.debuggingEnabled() && this.config.mercuryUnlocked);
  readonly mercuryBaseAvailable = computed(
    () => this.debuggingEnabled() && this.config.mercuryBaseAvailable
  );
  readonly mercuryShowGrid = computed(() => this.debuggingEnabled() && this.config.mercuryShowGrid);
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
