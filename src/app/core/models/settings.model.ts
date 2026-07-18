export interface SettingsValues {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  fullscreen: boolean;
  vsync: boolean;
  uiScale: number;
  textSizeMultiplier: number;
  colorblindMode: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  autosaveIntervalYears: number;
  confirmIrreversible: boolean;
  pauseOnSubPhaseChoice: boolean;
}

export const DEFAULT_SETTINGS: Readonly<SettingsValues> = {
  masterVolume: 0.8,
  musicVolume: 0.8,
  sfxVolume: 0.8,
  fullscreen: false,
  vsync: true,
  uiScale: 1,
  textSizeMultiplier: 1,
  colorblindMode: false,
  reducedMotion: false,
  highContrast: false,
  autosaveIntervalYears: 10,
  confirmIrreversible: true,
  pauseOnSubPhaseChoice: true,
};
