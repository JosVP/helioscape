import type { PlanetId, PlanetRotationDirection } from './planet.model';

export interface PlanetPhase { displayName: string; description: string; }

export interface PlanetData {
  id: PlanetId;
  displayName: string;
  dossier?: PlanetDossierData;
  unlock: PlanetUnlockDefinition;
  researchSlotPopulationThreshold?: number;
  initialState: PlanetInitialState;
  visual: PlanetVisualData;
  phases: PlanetPhase[];
}

export interface PlanetDossierData {
  subtitle: string;
  summary: string;
  systemDesignation: string;
  gravityEarthG: number;
  magneticFieldPercent: number;
  radiationLevel: 'Low' | 'Moderate' | 'High' | 'Extreme';
  radiationIndex: number;
  terraformingStage: number;
  stageLabels: string[];
  stageIcons: string[];
  nextMilestone: string;
  currentProject: PlanetProjectData;
}

export interface PlanetProjectData {
  name: string;
  description: string;
  progressPercent: number;
  remainingYears: number;
  energyGw: number;
}

export type PlanetUnlockDefinition = PlanetStartUnlockedDefinition | PlanetMissionUnlockDefinition
  | PlanetPhaseUnlockDefinition | PlanetYearUnlockDefinition | PlanetMercuryZoneUnlockDefinition;

export interface PlanetStartUnlockedDefinition { type: 'start_unlocked'; }
export interface PlanetMissionUnlockDefinition {
  type: 'mission'; missionId: string; transitYears: number; arrivalEventId?: string;
}
export interface PlanetPhaseUnlockDefinition {
  type: 'phase'; planetId: PlanetId; phase: number; minOperationalYears?: number;
  eventId?: string; setFlag?: string;
}
export interface PlanetYearUnlockDefinition {
  type: 'year'; year: number; eventId?: string; setFlag?: string;
}
export interface PlanetMercuryZoneUnlockDefinition {
  type: 'mercury_zone_selected'; eventId?: string; setFlag?: string;
}

export interface PlanetInitialState {
  atmospherePressure: number;
  temperatureCelsius: number;
  waterCoveragePercent?: number;
  oxygenPercent?: number;
  carbonDioxidePercent?: number;
  nitrogenPercent?: number;
  windSpeedKmh?: number;
  solarDayEarthDays?: number;
  terraformingPhase: number;
  axisSpinSpeed: number;
  axisRotationDirection: PlanetRotationDirection;
  cloudOpacity: number;
  cloudRotationSpeed: number;
  atmosphereColor: string;
  atmosphereDensity: number;
}

export interface PlanetVisualData {
  baseColor: string;
  axialTiltDegrees?: number;
  menuIcon?: string;
  layerTextures: Record<string, string>;
  tintSurfaceWithAtmosphere?: boolean;
  rings?: PlanetRingVisualData;
  atmosphereGlow?: PlanetAtmosphereGlowData;
  waterSpotUvs: [number, number][];
  greenSpotUvs: [number, number][];
  lavaSpotUvs?: [number, number][];
  lavaHueData?: { hotHue: number; cooledHue: number };
}

export interface PlanetRingVisualData {
  innerRadiusScale: number;
  outerRadiusScale: number;
  color: string;
  opacity: number;
}

export interface PlanetAtmosphereGlowData {
  enabled: boolean;
  color?: string;
  intensity?: number;
}
