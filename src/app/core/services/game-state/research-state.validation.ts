import type { PendingFork, ResearchArcLogEntry, SerializedGameState } from '@app/core/models';
import { isTimedResearchNode, RESEARCH_MILESTONE_IDS } from '@app/core/models/research-track.model';
import { hasLaunchedMercuryMission, MERCURY_OPENING_MISSION_ID } from '../../models/mercury-opening.model';
import type { DataService } from '../data.service';
import { getOutpostFindingId } from './outpost-life-findings';
import { RESEARCH_SLOT } from './research-state.selectors';

export function isNonTimedResearchId(id: string): boolean {
  return id === MERCURY_OPENING_MISSION_ID || RESEARCH_MILESTONE_IDS.some(milestone => milestone === id);
}

export function hasValidResearchState(state: SerializedGameState): boolean {
  const nonTimed = [MERCURY_OPENING_MISSION_ID, ...RESEARCH_MILESTONE_IDS];
  if (nonTimed.some(id => state.completedTechs.includes(id) || Object.hasOwn(state.completedResearchYears, id)
    || state.pendingFork?.techId === id)) return false;
  if (state.activeResearch.length && !hasLaunchedMercuryMission(state.planetUnlocks['mercury'])) return false;

  const seen = new Set(state.completedTechs);
  if (seen.size !== state.completedTechs.length) return false;
  let occupied = false;
  for (const track of state.activeResearch) {
    if (isNonTimedResearchId(track.trackId) || seen.has(track.trackId)
      || Object.hasOwn(state.completedResearchYears, track.trackId)) return false;
    if (track.isPaused ? track.slotId !== null : occupied || track.slotId !== RESEARCH_SLOT.id) return false;
    seen.add(track.trackId);
    occupied ||= !track.isPaused;
  }
  return true;
}

export function hasValidResearchReferences(state: SerializedGameState, data: DataService): boolean {
  const completed = new Set(state.completedTechs);
  const earnedCapabilities = new Set<string>();
  if (state.completedTechs.some(id => !isTimedResearchNode(data.getResearchNode(id)))) {
    for (const [planetId, bio] of Object.entries(state.bioPhases)) {
      data.getBioPhases(planetId).forEach((phase, index) => {
        if (phase.spilloverTech && bio.phases[index]?.status === 'complete') earnedCapabilities.add(phase.spilloverTech);
      });
    }
  }
  return state.completedTechs.every(id => isTimedResearchNode(data.getResearchNode(id)) || earnedCapabilities.has(id))
    && Object.entries(state.completedResearchYears).every(([id, year]) =>
      isTimedResearchNode(data.getResearchNode(id)) && completed.has(id) && validYear(year, state.gameYear))
    && state.activeResearch.every(track => {
      const node = data.getResearchNode(track.trackId);
      return isTimedResearchNode(node) && node.planet === track.planetId;
    })
    && (!state.pendingFork || matchesResearchFork(state.pendingFork, data))
    && Object.entries(state.arcLog).every(([arcId, entries]) =>
      !!data.getResearchArc(arcId) && new Set(entries.map(entry => entry.findingId)).size === entries.length
      && entries.every(entry => entry.arcId === arcId && validYear(entry.year, state.gameYear)
        && hasArcSource(entry, data, completed)));
}

export function matchesResearchFork(fork: PendingFork, data: DataService, choiceId?: string): boolean {
  const node = data.getTechNode(fork.techId);
  return !!node && node.planet === fork.planetId
    && node.effects.some(effect => effect.type === 'present_fork' && effect.forkId === fork.forkId
      && (choiceId === undefined || effect.choices.some(choice => choice.id === choiceId)));
}

function hasArcSource(entry: ResearchArcLogEntry, data: DataService, completed: ReadonlySet<string>): boolean {
  const finding = data.getResearchArc(entry.arcId)?.knownFindings.find(item => item.id === entry.findingId);
  if (finding) {
    const source = finding.requirement.slice('node:'.length);
    return finding.requirement.startsWith('node:') && isTimedResearchNode(data.getResearchNode(source))
      && completed.has(source) && entry.summary === finding.requirement && entry.eventId === finding.eventId;
  }
  return entry.arcId === 'hunt_for_life' && entry.eventId !== undefined
    && getOutpostFindingId(entry.eventId) === entry.findingId && !!data.getCultureEvent(entry.eventId);
}

function validYear(year: number, currentYear: number): boolean {
  return Number.isSafeInteger(year) && year > 0 && year <= currentYear;
}
