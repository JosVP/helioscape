import type { SerializedGameState } from '@app/core/models';

interface LegacyResearch {
  trackId?: string; nodeId?: string; planetId: string; slotId?: string | null;
  progressYears?: number; isPaused?: boolean; startYear?: number; elapsedBeforeStart?: number;
}

export function migrateSave(data: Partial<SerializedGameState>, from: number,
  target: number): SerializedGameState {
  let result = { ...data };
  if (from < 2) result = { ...result, version: 2 };
  if (from < 3) result = migrateTiming(result);
  if (from < 4) result = { ...result, completedResearchYears: result.completedResearchYears ?? {}, version: 4 };
  if (from < 5) result = migrateSlots(result);
  console.warn(`[SaveService] Migrating save from version ${from} → ${target}`);
  return result as SerializedGameState;
}

function migrateTiming(data: Partial<SerializedGameState>): Partial<SerializedGameState> {
  if (!Array.isArray(data.activeResearch)) return { ...data, version: 3 };
  const year = data.gameYear ?? 2033;
  return {
    ...data,
    activeResearch: (data.activeResearch as LegacyResearch[]).map((track) => ({
      trackId: track.trackId ?? '', planetId: track.planetId, slotId: track.slotId ?? null,
      isPaused: track.isPaused ?? false,
      startYear: track.isPaused ? year : year - (track.progressYears ?? 0),
      elapsedBeforeStart: track.isPaused ? (track.progressYears ?? 0) : 0,
    })),
    version: 3,
  };
}

function migrateSlots(data: Partial<SerializedGameState>): Partial<SerializedGameState> {
  const slots = visibleSlots(data);
  let next = 0;
  const activeResearch = Array.isArray(data.activeResearch)
    ? (data.activeResearch as LegacyResearch[]).map((track) => {
      const paused = track.isPaused === true || next >= slots.length;
      return {
        trackId: track.nodeId ?? track.trackId ?? '', planetId: track.planetId,
        slotId: paused ? null : track.slotId ?? slots[next++], isPaused: paused,
        startYear: track.startYear ?? data.gameYear ?? 2033,
        elapsedBeforeStart: track.elapsedBeforeStart ?? 0,
      };
    }) : data.activeResearch;
  return { ...data, activeResearch, arcLog: data.arcLog ?? {}, version: 5 };
}

function visibleSlots(data: Partial<SerializedGameState>): string[] {
  const slots = ['earth_core_1', 'earth_core_2'];
  if ((data.planets?.['mars']?.population ?? 0) >= 50_000) slots.push('mars_colony');
  if ((data.planets?.['venus']?.population ?? 0) >= 50_000) slots.push('venus_colony');
  return slots;
}
