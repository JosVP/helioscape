import type { BioPhaseState, CompositionSlot, PlanetBioComposerState, PlanetBioState } from '@app/core/models';

export function updateBioPhase(phases: Record<string, PlanetBioState>, planetId: string,
  phaseIndex: number, update: Partial<BioPhaseState>): Record<string, PlanetBioState> {
  const planet = phases[planetId];
  if (!planet || phaseIndex < 0 || phaseIndex >= planet.phases.length) return phases;
  const updated = [...planet.phases];
  updated[phaseIndex] = { ...updated[phaseIndex], ...update } as BioPhaseState;
  return { ...phases, [planetId]: { ...planet, phases: updated } };
}

export function addBioRequest(phases: Record<string, PlanetBioState>, planetId: string,
  requestId: string): Record<string, PlanetBioState> {
  const planet = phases[planetId];
  if (!planet || planet.requestsSent.includes(requestId)) return phases;
  return { ...phases, [planetId]: { ...planet, requestsSent: [...planet.requestsSent, requestId] } };
}

export function assignOrganism(composers: Record<string, PlanetBioComposerState>, planetId: string,
  slotId: string, organismId: string): Record<string, PlanetBioComposerState> {
  const composer = composers[planetId];
  if (!composer || composer.committed || !composer.slots.some((slot) => slot.id === slotId)) {
    return composers;
  }
  const slots: CompositionSlot[] = composer.slots.map((slot) => slot.id === slotId
    ? { ...slot, assignedOrganismId: organismId } : slot);
  return { ...composers, [planetId]: { ...composer, slots } };
}

export function commitComposition(composers: Record<string, PlanetBioComposerState>, planetId: string,
  year: number): Record<string, PlanetBioComposerState> {
  const composer = composers[planetId];
  if (!composer || composer.committed) return composers;
  return { ...composers, [planetId]: { ...composer, committed: true, progressStartYear: year } };
}

export function updateCompositionProgress(composers: Record<string, PlanetBioComposerState>,
  planetId: string, progressFraction: number,
  firedMilestoneIds: string[]): Record<string, PlanetBioComposerState> {
  const composer = composers[planetId];
  if (!composer) return composers;
  return { ...composers, [planetId]: { ...composer, progressFraction, firedMilestoneIds } };
}
