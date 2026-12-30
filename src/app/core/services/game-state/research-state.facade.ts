import type { ResearchArcLogEntry } from '@app/core/models';
import { isTimedResearchNode } from '@app/core/models/research-track.model';
import { EuropaImpactOrderFacade } from './europa-impact-order.facade';
import {
  addCompletedTech, addResearchArcFinding, completeResearchTrack, pauseResearchTrack,
  resumeResearchTrack, startResearchTrack,
} from './research-state.reducer';
import { RESEARCH_SLOT } from './research-state.selectors';
import { isNonTimedResearchId } from './research-state.validation';

export abstract class ResearchStateFacade extends EuropaImpactOrderFacade {
  unlockTech(techId: string): void {
    if (isNonTimedResearchId(techId)) return;
    const tracks = this._activeResearch();
    if (tracks.some(track => track.trackId === techId)) {
      this._activeResearch.set(tracks.filter(track => track.trackId !== techId));
    }
    this._completedTechs.update(techs => addCompletedTech(techs, techId));
  }

  startResearch(trackId: string, planetId: string): boolean {
    const tracks = this._activeResearch();
    if (!this.canOccupyResearchSlot(trackId, planetId) || tracks.some(track => track.trackId === trackId)) {
      return false;
    }
    this._activeResearch.set(startResearchTrack(tracks, trackId, planetId, this.gameYear(), RESEARCH_SLOT.id));
    return true;
  }

  pauseResearch(trackId: string): void {
    this._activeResearch.update(tracks => pauseResearchTrack(tracks, trackId, this.gameYear()));
  }

  resumeResearch(trackId: string): boolean {
    const tracks = this._activeResearch();
    const track = tracks.find(candidate => candidate.trackId === trackId);
    if (!track?.isPaused || !this.canOccupyResearchSlot(trackId, track.planetId)) return false;
    this._activeResearch.set(resumeResearchTrack(tracks, trackId, this.gameYear(), RESEARCH_SLOT.id));
    return true;
  }

  completeResearch(trackId: string, completedYear = this.gameYear()): boolean {
    const tracks = this._activeResearch();
    if (!this.mercuryMissionLaunched() || isNonTimedResearchId(trackId)
      || !tracks.some(track => track.trackId === trackId && !track.isPaused)) return false;
    const state = completeResearchTrack(tracks, this._completedTechs(), this._completedResearchYears(),
      trackId, completedYear);
    this._activeResearch.set(state.active);
    this._completedTechs.set(state.completed);
    this._completedResearchYears.set(state.completedYears);
    return true;
  }

  addArcFinding(entry: ResearchArcLogEntry): void {
    this._arcLog.update(log => addResearchArcFinding(log, entry));
  }

  private canOccupyResearchSlot(trackId: string, planetId: string): boolean {
    if (!this.mercuryMissionLaunched() || this.availableResearchSlots().length === 0
      || this._completedTechs().includes(trackId) || isNonTimedResearchId(trackId)) return false;
    const node = this.data.getResearchNode(trackId);
    return isTimedResearchNode(node) && node.planet === planetId;
  }
}
