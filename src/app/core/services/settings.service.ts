import { computed, inject, Injectable, signal, type Signal } from '@angular/core';
import { DEFAULT_SETTINGS, type SettingsValues } from '@app/core/models/settings.model';
import { AudioService } from './audio.service';
import { applySettingsPresentation } from './settings/settings-presentation';

export type { SettingsValues } from '@app/core/models/settings.model';

const STORAGE_KEY = 'helioscape_settings';

/** Player settings state, browser persistence, and presentation synchronization. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly audio = inject(AudioService);
  private readonly values = signal<SettingsValues>({ ...DEFAULT_SETTINGS });

  readonly masterVolume: Signal<number> = computed(() => this.values().masterVolume);
  readonly musicVolume: Signal<number> = computed(() => this.values().musicVolume);
  readonly sfxVolume: Signal<number> = computed(() => this.values().sfxVolume);
  readonly fullscreen: Signal<boolean> = computed(() => this.values().fullscreen);
  readonly vsync: Signal<boolean> = computed(() => this.values().vsync);
  readonly uiScale: Signal<number> = computed(() => this.values().uiScale);
  readonly textSizeMultiplier: Signal<number> = computed(() => this.values().textSizeMultiplier);
  readonly colorblindMode: Signal<boolean> = computed(() => this.values().colorblindMode);
  readonly reducedMotion: Signal<boolean> = computed(() => this.values().reducedMotion);
  readonly highContrast: Signal<boolean> = computed(() => this.values().highContrast);
  readonly autosaveIntervalYears: Signal<number> = computed(() => this.values().autosaveIntervalYears);
  readonly confirmIrreversible: Signal<boolean> = computed(() => this.values().confirmIrreversible);
  readonly pauseOnSubPhaseChoice: Signal<boolean> = computed(() => this.values().pauseOnSubPhaseChoice);

  constructor() {
    const settings = {
      ...this.loadSettings(),
      masterVolume: DEFAULT_SETTINGS.masterVolume,
    };
    this.values.set(settings);
    applySettingsPresentation(settings);
  }

  get<K extends keyof SettingsValues>(key: K): SettingsValues[K] {
    return this.values()[key];
  }

  set<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]): void {
    const settings = { ...this.values(), [key]: value };
    this.values.set(settings);
    applySettingsPresentation(settings);
    this.syncAudioVolumes();
    this.persistSettings(settings);
  }

  resetToDefaults(): void {
    const settings = { ...DEFAULT_SETTINGS };
    this.values.set(settings);
    applySettingsPresentation(settings);
    this.syncAudioVolumes();
    this.persistSettings(settings);
  }

  syncAudioVolumes(): void {
    if (!this.audio.isInitialised()) return;
    this.audio.setVolumes({
      master: this.masterVolume(),
      music: this.musicVolume(),
      sfx: this.sfxVolume(),
    });
  }

  private loadSettings(): SettingsValues {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(stored) as Partial<SettingsValues>;
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch (error) {
      console.error('Failed to load settings, using defaults:', error);
      return { ...DEFAULT_SETTINGS };
    }
  }

  private persistSettings(settings: SettingsValues): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to persist settings:', error);
    }
  }
}
