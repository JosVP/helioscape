import type { ActiveResearchTrack, PlanetState, ResearchSlot } from '@app/core/models';
import type { DataService } from '../data.service';
import { DEFAULT_COLONY_RESEARCH_SLOT_POPULATION_THRESHOLD } from './game-state.defaults';

export function buildVisibleResearchSlots(
  planets: Record<string, PlanetState>,
  data: DataService,
): ResearchSlot[] {
  const slots: ResearchSlot[] = [
    { id: 'earth_core_1', displayName: 'Earth Research I', planetId: 'earth', kind: 'default' },
    { id: 'earth_core_2', displayName: 'Earth Research II', planetId: 'earth', kind: 'default' },
  ];
  for (const planetId of ['mars', 'venus']) {
    const planet = planets[planetId];
    const planetData = data.getPlanet(planetId);
    const threshold = planetData.researchSlotPopulationThreshold ?? DEFAULT_COLONY_RESEARCH_SLOT_POPULATION_THRESHOLD;
    if (!planet || planet.population < threshold) continue;
    slots.push({
      id: `${planetId}_colony`,
      displayName: `${planetData.displayName} Research`,
      planetId,
      kind: 'colony',
      populationThreshold: threshold,
    });
  }
  return slots;
}

export function buildOccupiedResearchSlotIds(
  activeResearch: readonly ActiveResearchTrack[],
  visibleSlots: readonly ResearchSlot[],
): Set<string> {
  const occupied = new Set<string>();
  const active = activeResearch.filter((track) => !track.isPaused);
  if (active.some((track) => track.slotId === 'collaborative')) {
    for (const slot of visibleSlots) occupied.add(slot.id);
    return occupied;
  }
  for (const track of active) {
    if (track.slotId) occupied.add(track.slotId);
  }
  return occupied;
}
