import { Injectable, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';
import type { ResearchNode, ResearchSlot } from '@app/core/models';
import { TechTreeService } from './tech-tree.service';

/**
 * ResearchService — pure system service.
 *
 * Drives progress on all active research nodes using visible research slots.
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
    return node ? { durationYears: node.durationYears } : null;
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
    const dueTracks = this.gameState.activeResearch().flatMap((track, order) => {
      if (track.isPaused) return [];
      const def = this.getTrackDef(track.trackId);
      if (!def || this.elapsed(track, year) < def.durationYears) return [];
      const remainingYears = Math.max(0, def.durationYears - track.elapsedBeforeStart);
      return [{ track, order, completionYear: track.startYear + Math.ceil(remainingYears) }];
    }).sort((a, b) => a.completionYear - b.completionYear || a.order - b.order);

    for (const { track, completionYear } of dueTracks) {
      this._completeTrack(track.trackId, track.planetId, completionYear);
    }
  }

  private _completeTrack(trackId: string, planetId: string, year: number): void {
    this.gameState.completeResearch(trackId, year);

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
    return node ? this.canStartResearchNode(node, node.planet) : false;
  }

  /** Starts or resumes a ResearchTrack. */
  startTrack(trackId: string, planetId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    const existing = this.gameState.activeResearch().find((t) => t.trackId === trackId);
    if (existing?.isPaused) {
      this.resumeTrack(trackId);
      return;
    }
    const node = this.data.getResearchNode(trackId);
    if (!node) return;
    const slotId = this.getAssignableSlotId(node);
    if (!slotId || !this.canStartResearchNode(node, planetId)) return;
    this.gameState.startResearch(trackId, planetId, this.gameState.gameYear(), slotId);
    this.eventBus.researchTrackStarted$.next({ trackId, planetId });
    this.completeIfInstant(trackId, planetId);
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
    if (!node) return false;
    return this.canStartResearchNode(node, planetId);
  }

  /**
   * Starts a TechNode as a timed track, or resumes it if paused.
   * Does nothing if canStartTechTrack returns false.
   */
  startTechTrack(nodeId: string, planetId: string): void {
    if (!this.commandBoundary.synchronize()) return;
    const existing = this.gameState.activeResearch().find((t) => t.trackId === nodeId);
    if (existing?.isPaused) {
      this.resumeTrack(nodeId);
      return;
    }
    const node = this.data.getResearchNode(nodeId);
    if (!node) return;
    const slotId = this.getAssignableSlotId(node);
    if (!slotId || !this.canStartTechTrack(nodeId, planetId)) return;
    this.gameState.startResearch(nodeId, planetId, this.gameState.gameYear(), slotId);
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
    if (!this.commandBoundary.synchronize()) return;
    const track = this.gameState.activeResearch().find((t) => t.trackId === trackId);
    if (!track?.isPaused) return;
    const node = this.data.getResearchNode(trackId);
    if (!node) return;
    const slotId = this.getAssignableSlotId(node);
    if (!slotId) return;
    this.gameState.resumeResearch(trackId, slotId);
    this.eventBus.researchTrackStarted$.next({ trackId, planetId: track.planetId });
    this.completeIfInstant(trackId, track.planetId);
  }

  private completeIfInstant(trackId: string, planetId: string): void {
    if (this.debug.researchHubInstantResearch()) {
      this._completeTrack(trackId, planetId, this.gameState.gameYear());
    }
  }

  private canStartResearchNode(node: ResearchNode, planetId: string): boolean {
    if (this.gameState.completedTechs().includes(node.id)) return false;
    const existing = this.gameState.activeResearch().find((track) => track.trackId === node.id);
    if (existing && !existing.isPaused) return false;
    if (existing?.isPaused) return this.getAssignableSlotId(node) !== null;
    if (!this.techTree.canUnlock(planetId, node.id)) return false;
    return this.getAssignableSlotId(node) !== null;
  }

  private getAssignableSlotId(node: ResearchNode): string | null {
    const freeSlots = this.getFreeSlotsForNode(node);
    if (node.collaborative) {
      return freeSlots.length === this.gameState.visibleResearchSlots().length ? 'collaborative' : null;
    }
    return freeSlots[0]?.id ?? null;
  }

  private getFreeSlotsForNode(node: ResearchNode): ResearchSlot[] {
    if (this.hasRunningCollaborativeResearch()) return [];
    return this.gameState.availableResearchSlots().filter((slot) => this.canSlotRunNode(slot, node));
  }

  private canSlotRunNode(slot: ResearchSlot, node: ResearchNode): boolean {
    if (slot.kind === 'default') {
      return node.colonySlotPlanet === undefined;
    }
    return node.colonySlotPlanet === slot.planetId || node.planet === slot.planetId;
  }

  private hasRunningCollaborativeResearch(): boolean {
    return this.gameState.activeResearch().some((track) => !track.isPaused && track.slotId === 'collaborative');
  }
}

