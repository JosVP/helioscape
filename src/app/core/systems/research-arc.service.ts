import { globalCultureEventRequest } from '@app/core/models/culture-event.model';
import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ResearchArcKnownFinding, ResearchArcLogEntry, ResearchTransfer } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';

@Injectable({ providedIn: 'root' })
export class ResearchArcService {
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly gameState = inject(GameStateService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.eventBus.researchCompleted$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((nodeId) => this.recordFindingsForCompletedNode(nodeId));
    effect(() => {
      const completed = this.gameState.completedTechs();
      this.gameState.completedResearchYears();
      this.gameState.timelineRevision();
      untracked(() => {
        const revision = this.gameState.timelineRevision();
        for (const id of completed) {
          if (revision !== this.gameState.timelineRevision()) break;
          this.recordFindingsForCompletedNode(id);
        }
      });
    });
  }

  isTransferActive(toNodeId: string, fromNodeId: string): boolean {
    const node = this.data.getResearchNode(toNodeId);
    if (!node?.transfersFrom?.some((transfer) => transfer.fromNodeId === fromNodeId)) {
      return false;
    }
    return this.gameState.completedTechs().includes(fromNodeId);
  }

  getActiveTransfersForNode(nodeId: string): ResearchTransfer[] {
    const node = this.data.getResearchNode(nodeId);
    if (!node?.transfersFrom) return [];
    const completed = new Set(this.gameState.completedTechs());
    return node.transfersFrom.filter((transfer) => completed.has(transfer.fromNodeId));
  }

  private recordFindingsForCompletedNode(nodeId: string): void {
    const revision = this.gameState.timelineRevision();
    const node = this.data.getResearchNode(nodeId);
    const year = this.gameState.completedResearchYears()[nodeId];
    if (!node?.arcIds?.length || node.automaticMilestone || node.openingAction ||
        !this.gameState.completedTechs().includes(nodeId) || year === undefined) return;

    for (const arcId of node.arcIds) {
      const arc = this.data.getResearchArc(arcId);
      for (const finding of arc?.knownFindings ?? []) {
        if (revision !== this.gameState.timelineRevision()) return;
        if (!this.findingMatchesNode(finding, nodeId) || this.hasFinding(arcId, finding.id)) continue;
        const entry: ResearchArcLogEntry = {
          arcId, findingId: finding.id, year, title: finding.title,
          summary: finding.requirement, eventId: finding.eventId,
        };
        this.gameState.addArcFinding(entry);
        if (finding.eventId) {
          const request = { ...globalCultureEventRequest(finding.eventId), queuedAtYear: year };
          this.gameState.addToEventQueue({ ...request, priority: false, wasInterrupted: false });
          this.eventBus.cultureEventRequested$.next(request);
        }
      }
    }
  }

  private findingMatchesNode(finding: ResearchArcKnownFinding, nodeId: string): boolean {
    return finding.requirement === nodeId || finding.requirement === `node:${nodeId}`;
  }

  private hasFinding(arcId: string, findingId: string): boolean {
    return this.gameState.arcLog()[arcId]?.some((entry) => entry.findingId === findingId) ?? false;
  }
}
