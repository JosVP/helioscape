export interface PlanetBioState {
  currentPhaseIndex: number;
  phases: BioPhaseState[];
  odnBuilt: boolean;
  bioreactorBatchesActive: number;
  precipitationEnginesBuilt: number;
  atmosphericCatalystShipsBuilt: number;
  requestsSent: string[];
  discoveredOrganisms: string[];
}

export interface BioPhaseState {
  status: 'locked' | 'available' | 'running' | 'complete' | 'collapsed';
  actionsTaken: string[];
  progressYears: number;
  durationYears: number;
  startedYear: number;
  completedYear: number;
}
