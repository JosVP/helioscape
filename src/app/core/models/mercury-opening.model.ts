import type { PlanetUnlockState } from './game-state.model';

export const MERCURY_OPENING_MISSION_ID = 'earth_launch_mercury_mission';

export function hasLaunchedMercuryMission(mercury: PlanetUnlockState | undefined): boolean {
  return mercury?.missionId === MERCURY_OPENING_MISSION_ID
    && (mercury.status === 'in_transit' || mercury.status === 'unlocked')
    && mercury.committedYear !== undefined && Number.isSafeInteger(mercury.committedYear)
    && mercury.transitStartYear === mercury.committedYear
    && mercury.arrivalYear !== undefined && Number.isSafeInteger(mercury.arrivalYear)
    && mercury.arrivalYear > mercury.committedYear;
}
