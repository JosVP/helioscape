export type JovianMoonId = 'europa' | 'ganymede' | 'callisto';
export type JovianMoonDestinationId = 'mars' | 'venus';
export type JovianMoonMissionStatus = 'native' | 'in_transit' | 'captured' | 'destroyed';
export type JovianMoonMissionOutcome = 'capture' | 'impact';

export interface JovianMoonMissionState {
  readonly moonId: JovianMoonId;
  readonly status: JovianMoonMissionStatus;
  readonly destinationPlanetId: JovianMoonDestinationId | null;
  readonly outcome: JovianMoonMissionOutcome | null;
  readonly departureYear: number | null;
  readonly arrivalYear: number | null;
}

export function createInitialJovianMoonMissions(): Record<JovianMoonId, JovianMoonMissionState> {
  return {
    europa: createNativeMission('europa'),
    ganymede: createNativeMission('ganymede'),
    callisto: createNativeMission('callisto'),
  };
}

function createNativeMission(moonId: JovianMoonId): JovianMoonMissionState {
  return {
    moonId,
    status: 'native',
    destinationPlanetId: null,
    outcome: null,
    departureYear: null,
    arrivalYear: null,
  };
}