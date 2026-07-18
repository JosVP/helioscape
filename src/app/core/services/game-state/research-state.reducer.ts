import type { ActiveResearchTrack, ResearchArcLogEntry } from '@app/core/models';

export interface CompletedResearchState {
  active: ActiveResearchTrack[];
  completed: string[];
  completedYears: Record<string, number>;
}

export function addCompletedTech(techs: string[], techId: string): string[] {
  return techs.includes(techId) ? techs : [...techs, techId];
}

export function startResearchTrack(active: ActiveResearchTrack[], trackId: string,
  planetId: string, startYear: number, slotId: string | null): ActiveResearchTrack[] {
  return [...active, { trackId, planetId, slotId, isPaused: false, startYear, elapsedBeforeStart: 0 }];
}

export function pauseResearchTrack(active: ActiveResearchTrack[], trackId: string,
  year: number): ActiveResearchTrack[] {
  return active.map((track) => {
    if (track.trackId !== trackId || track.isPaused) return track;
    return {
      ...track,
      slotId: null,
      isPaused: true,
      elapsedBeforeStart: track.elapsedBeforeStart + (year - track.startYear),
      startYear: year,
    };
  });
}

export function resumeResearchTrack(active: ActiveResearchTrack[], trackId: string,
  year: number, slotId: string | null): ActiveResearchTrack[] {
  return active.map((track) => track.trackId === trackId && track.isPaused
    ? { ...track, slotId, isPaused: false, startYear: year }
    : track);
}

export function completeResearchTrack(active: ActiveResearchTrack[], completed: string[],
  completedYears: Record<string, number>, trackId: string, year: number): CompletedResearchState {
  return {
    active: active.filter((track) => track.trackId !== trackId),
    completed: addCompletedTech(completed, trackId),
    completedYears: completedYears[trackId] === year
      ? completedYears : { ...completedYears, [trackId]: year },
  };
}

export function addResearchArcFinding(log: Record<string, ResearchArcLogEntry[]>,
  entry: ResearchArcLogEntry): Record<string, ResearchArcLogEntry[]> {
  const entries = log[entry.arcId] ?? [];
  if (entries.some((existing) => existing.findingId === entry.findingId)) return log;
  return { ...log, [entry.arcId]: [...entries, entry] };
}
