import type { PlanetUnlockState } from '@app/core/models';

type Unlocks = Record<string, PlanetUnlockState>;

export function commitMission(states: Unlocks, planetId: string, missionId: string,
  startYear: number, arrivalYear: number): Unlocks {
  const current = states[planetId];
  if (!current || current.status !== 'mission_available' || current.missionId !== missionId
    || !Number.isSafeInteger(startYear) || !Number.isSafeInteger(arrivalYear)
    || arrivalYear <= startYear) return states;
  return { ...states, [planetId]: { ...current, status: 'in_transit', missionId,
    committedYear: startYear, transitStartYear: startYear, arrivalYear } };
}

export function unlockPlanet(states: Unlocks, planetId: string, year: number): Unlocks {
  const current = states[planetId];
  if (!current || current.status === 'unlocked') return states;
  return { ...states, [planetId]: { ...current, status: 'unlocked', unlockedYear: year } };
}

export function addFiredUnlockFlag(states: Unlocks, planetId: string, flag: string): Unlocks {
  const current = states[planetId];
  if (!current || current.firedFlags.includes(flag)) return states;
  return { ...states, [planetId]: { ...current, firedFlags: [...current.firedFlags, flag] } };
}
