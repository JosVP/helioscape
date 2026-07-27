import type { PlanetId, PlanetRotationDirection } from './planet.model';

export interface PlanetState {
  id: PlanetId;
  atmospherePressure: number;
  temperatureCelsius: number;
  terraformingPhase: number;
  terraformingProgress: number;
  terraformingChoices: Record<string, TerraformingChoice>;
  lockedOutChoices: string[];
  population: number;
  waterCoveragePercent?: number;
  oxygenPercent?: number;
  carbonDioxidePercent?: number;
  nitrogenPercent?: number;
  windSpeedKmh?: number;
  solarDayEarthDays?: number;
  vegetationCoveragePercent?: number;
  hasBiodome: boolean;
  visualParams: PlanetVisualParams;
  terraformStartYear: number;
  terraformEndYear: number;
  marsRadiationClearYear?: number;
}

export interface TerraformingChoice {
  active: boolean;
  startedYear: number;
  permanent: boolean;
}

export interface PlanetVisualParams {
  waterGrowthRadius: number;
  waterOpacity: number;
  greenGrowthRadius: number;
  greenOpacity: number;
  lavaOpacity: number;
  lavaHueShift: number;
  cloudOpacity: number;
  atmosphereDensity: number;
  atmosphereColor: string;
  cloudRotationSpeed: number;
  axisSpinSpeed: number;
  axisRotationDirection: PlanetRotationDirection;
  cityLightsIntensity: number;
}

export interface PlanetEnvironmentPatch {
  atmospherePressure?: number;
  temperatureCelsius?: number;
  waterCoveragePercent?: number;
  oxygenPercent?: number;
  carbonDioxidePercent?: number;
  nitrogenPercent?: number;
  windSpeedKmh?: number;
  solarDayEarthDays?: number;
  vegetationCoveragePercent?: number;
}
