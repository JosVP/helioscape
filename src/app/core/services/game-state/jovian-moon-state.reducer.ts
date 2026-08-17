import type {
  JovianMoonDestinationId, JovianMoonId, JovianMoonMissionOutcome, JovianMoonMissionState,
} from '@app/core/models';

export function startJovianMoonMission(
  missions: Record<string, JovianMoonMissionState>,
  moonId: JovianMoonId,
  destinationPlanetId: JovianMoonDestinationId,
  outcome: JovianMoonMissionOutcome,
  departureYear: number,
  arrivalYear: number,
): Record<string, JovianMoonMissionState> {
  const current = missions[moonId];
  if (!current || current.status !== 'native' || !isLegalMission(moonId, destinationPlanetId, outcome)) {
    return missions;
  }
  if (destinationPlanetId === 'venus' && hasVenusMission(missions)) return missions;
  return {
    ...missions,
    [moonId]: { moonId, status: 'in_transit', destinationPlanetId, outcome, departureYear, arrivalYear },
  };
}

export function completeJovianMoonMissions(
  missions: Record<string, JovianMoonMissionState>, year: number,
): Record<string, JovianMoonMissionState> {
  let changed = false;
  const next: Record<string, JovianMoonMissionState> = {};
  for (const [moonId, mission] of Object.entries(missions)) {
    if (mission.status !== 'in_transit' || mission.arrivalYear === null || mission.arrivalYear > year) {
      next[moonId] = mission;
      continue;
    }
    changed = true;
    next[moonId] = { ...mission, status: mission.outcome === 'impact' ? 'destroyed' : 'captured' };
  }
  return changed ? next : missions;
}

function isLegalMission(
  moonId: JovianMoonId,
  destinationPlanetId: JovianMoonDestinationId,
  outcome: JovianMoonMissionOutcome,
): boolean {
  return moonId === 'europa'
    ? destinationPlanetId === 'venus' && outcome === 'impact'
    : outcome === 'capture';
}

function hasVenusMission(missions: Record<string, JovianMoonMissionState>): boolean {
  return Object.values(missions).some((mission) =>
    mission.destinationPlanetId === 'venus' && mission.status !== 'native');
}