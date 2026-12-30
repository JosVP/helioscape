import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';
import { TechTreeService } from './tech-tree.service';

/**
 * ResearchService — pure system service.
 *
 * Drives progress on the project occupying the research slot.
 *
 * Progress is derived from (startYear, elapsedBeforeStart, currentYear) — pure
 * integer arithmetic, save/load safe, no stored progress floats.
 *
 * This service holds NO state. All state lives in GameStateService.
 */
@Injectable({ providedIn: 'root' })
export class ResearchService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly techTree = inject(TechTreeService);
  private readonly debug = inject(DebugService);
  private readonly commandBoundary = inject(SimulationCommandBoundaryService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);

  constructor() {
    this.coordinator.registerYearProcessor({
      id: 'research',
      order: SimulationYearOrder.Research,
      processYear: (year) => this.processYear(year),
    });
  }

  /**
   * Returns duration for a canonical ResearchNode entry.
   * Returns null when the id is unknown.
   */
  private getTrackDef(trackId: string): { durationYears: number } | null {
    const node = this.data.getResearchNode(trackId);
    return node && !node.openingAction && !node.automaticMilestone ? { durationYears: node.durationYears } : null;
  }

  /** Elapsed years for a track at the given current year. */
  private elapsed(
    track: { startYear: number; elapsedBeforeStart: number; isPaused: boolean },
    year: number
  ): number {
    return track.elapsedBeforeStart + (track.isPaused ? 0 : year - track.startYear);
  }

  /** Completes due tracks at their first due year, even when the clock skips years. */
  processYear(year: number): void {
    const track = this.gameState.activeResearch().find(candidate => !candidate.isPaused);
    if (!track) return;
    const def = this.getTrackDef(track.trackId);
    if (!def || this.elapsed(track, year) < def.durationYears) return;
    const remainingYears = Math.max(0, def.durationYears - track.elapsedBeforeStart);
    this._completeTrack(track.trackId, track.planetId, track.startYear + Math.ceil(remainingYears));
  }

  private _completeTrack(trackId: string, planetId: string, year: number): void {
    if (!this.gameState.completeResearch(trackId, year)) return;

    if (this.data.getTechNode(trackId)) {
      // Delegate to TechTreeService (handles fork logic etc.).
      this.techTree.completeNodeResearch(planetId, trackId, year);
      this.eventBus.researchCompleted$.next(trackId);
    }
  }

  // ---------------------------------------------------------------------------
  // Public API — ResearchTrack (research-tracks.json) path
  // ---------------------------------------------------------------------------

  /**
   * Returns true if a ResearchTrack can be started.
   */
  canStartTrack(trackId: string): boolean {
    const node = this.data.getResearchNode(trackId);
    return node !== undefined && this.canStartTechTrack(trackId, node.planet);
  }

  /** Starts or resumes a ResearchTrack. */
  startTrack(trackId: string, planetId: string): void {
    this.startTechTrack(trackId, planetId);
  }

  // ---------------------------------------------------------------------------
  // Public API — TechNode path (called from ResearchHub)
  // ---------------------------------------------------------------------------

  /**
   * Returns true if a TechNode can be queued as a timed track.
   * Prereqs are verified by TechTreeService.canUnlock(); capacity is checked here.
   */
  canStartTechTrack(nodeId: string, planetId: string): boolean {
    const node = this.data.getResearchNode(nodeId);
    if (!this.gameState.mercuryMissionLaunched() || !node || node.openingAction || node.planet !== planetId
      || node.automaticMilestone || this.gameState.completedTechs().includes(nodeId)
      || this.gameState.availableResearchSlots().length === 0) return false;
    const existing = this.gameState.activeResearch().find(track => track.trackId === nodeId);
    return existing ? existing.isPaused : this.techTree.canUnlock(planetId, nodeId);
  }

  /**
   * Starts a TechNode as a timed track, or resumes it if paused.
   * Does nothing if canStartTechTrack returns false.
   */
  startTechTrack(nodeId: string, planetId: string): void {
    if (!this.gameState.mercuryMissionLaunched() || !this.commandBoundary.synchronize()
      || !this.canStartTechTrack(nodeId, planetId)) return;
    const existing = this.gameState.activeResearch().find((t) => t.trackId === nodeId);
    if (existing?.isPaused) {
      this.resumePausedTrack(nodeId, planetId);
      return;
    }
    if (!this.gameState.startResearch(nodeId, planetId)) return;
    this.eventBus.researchTrackStarted$.next({ trackId: nodeId, planetId });
    this.completeIfInstant(nodeId, planetId);
  }

  /** Pauses a running track (ResearchTrack or TechNode). */
  pauseTrack(trackId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    const track = this.gameState.activeResearch().find((t) => t.trackId === trackId);
    if (!track || track.isPaused) return;
    this.gameState.pauseResearch(trackId);
  }

  /** Resumes a paused track after checking that a compatible research slot is free. */
  resumeTrack(trackId: string): void {
    if (!this.gameState.mercuryMissionLaunched() || !this.commandBoundary.synchronize()) return;
    const track = this.gameState.activeResearch().find((t) => t.trackId === trackId);
    if (!track?.isPaused) return;
    this.resumePausedTrack(trackId, track.planetId);
  }

  private resumePausedTrack(trackId: string, planetId: string): void {
    if (!this.canStartTechTrack(trackId, planetId) || !this.gameState.resumeResearch(trackId)) return;
    this.eventBus.researchTrackStarted$.next({ trackId, planetId });
    this.completeIfInstant(trackId, planetId);
  }

  private completeIfInstant(trackId: string, planetId: string): void {
    if (this.debug.researchHubInstantResearch()) {
      this._completeTrack(trackId, planetId, this.gameState.gameYear());
    }
  }

}

