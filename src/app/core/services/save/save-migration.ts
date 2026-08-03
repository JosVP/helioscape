import type { SerializedGameState } from '@app/core/models';
import {
  DYSON_ENERGY_PER_PANEL,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
} from '@app/core/systems/dyson.config';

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
  if (from < 6) result = migrateDysonPhysics(result);
  if (from < 7) result = { ...result, dysonPanelsAwaitingLaunch: 0, version: 7 };
  if (from < 8) result = removeLegacyStartingMiners(result);
  console.warn(`[SaveService] Migrating save from version ${from} → ${target}`);
  return result as SerializedGameState;
}

function removeLegacyStartingMiners(
  data: Partial<SerializedGameState>
): Partial<SerializedGameState> {
  const miners = data.mercuryMiners;
  return {
    ...data,
    mercuryMiners: miners
      ? { ...miners, poolCount: Math.max(0, miners.poolCount - 3) }
      : { poolCount: 0, assignments: {} },
    version: 8,
  };
}

function migrateDysonPhysics(data: Partial<SerializedGameState>): Partial<SerializedGameState> {
  const panelCount = Math.max(0, Math.min(
    data.dysonPanelCount ?? 0,
    TOTAL_PANELS_FOR_FULL_COVERAGE,
  ));
  const tier = data.dysonPanelTier ?? 'basic';
  const coverage = panelCount / TOTAL_PANELS_FOR_FULL_COVERAGE * 100;
  return {
    ...data,
    dysonPanelCount: panelCount,
    dysonCoveragePercent: coverage,
    dysonEnergyWatts: panelCount * DYSON_ENERGY_PER_PANEL[tier],
    completedMilestones: filterInvalidDysonMilestones(data.completedMilestones ?? [], coverage),
    cultureEventQueue: filterInvalidDysonEvents(data.cultureEventQueue ?? [], coverage),
    cultureEventHistory: filterInvalidDysonEvents(data.cultureEventHistory ?? [], coverage),
    version: 6,
  };
}

function filterInvalidDysonMilestones(milestones: string[], coverage: number): string[] {
  const minimumCoverage: Readonly<Record<string, number>> = {
    dyson_10_percent: 10,
    dyson_25_percent: 25,
    dyson_50_percent: 50,
    dyson_100_percent: 100,
    type_1: 15,
    first_era_complete: 50,
    type_2: 100,
  };
  return milestones.filter((id) => coverage >= (minimumCoverage[id] ?? 0));
}

function filterInvalidDysonEvents<T extends { eventId: string }>(events: T[], coverage: number): T[] {
  const minimumCoverage: Readonly<Record<string, number>> = {
    ce_dyson_10_percent: 10,
    ce_dyson_25_percent: 25,
    ce_dyson_50_percent: 50,
    ce_type1_reached: 15,
    ce_first_era_complete: 50,
    ce_type2_reached: 100,
  };
  return events.filter((event) => coverage >= (minimumCoverage[event.eventId] ?? 0));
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
