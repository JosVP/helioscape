import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnDestroy, ViewChild,
  computed, effect, inject, input, output, signal, untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ResearchNode } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { PlanetUnlockService } from '@app/core/systems/planet-unlock.service';
import { ResearchService } from '@app/core/systems/research.service';
import { TechTreeService } from '@app/core/systems/tech-tree.service';
import { ResearchSlotStripComponent } from '@app/shared/components/research-slot-strip/research-slot-strip.component';
import { ForkChoiceModalComponent } from './fork-choice-modal/fork-choice-modal.component';
import { buildResearchDetailsViewModel } from './research-hub-details.presenter';
import { ResearchHubFeedbackService } from './research-hub-feedback.service';
import { buildResearchMapNodes, defaultResearchSelection } from './research-hub-presenter';
import { buildResearchMapLines } from './research-map-links';
import { buildResearchHubEntries } from './research-hub-entries';
import { ResearchHexMapComponent } from './research-hex-map/research-hex-map.component';
import type { ResearchNodeEntry } from './research-hub-view.model';
import { ResearchNodeDetailsComponent } from './research-node-details/research-node-details.component';
import { ResearchScienceRecordsComponent } from './research-science-records.component';

@Component({
  selector: 'app-research-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForkChoiceModalComponent,
    ResearchHexMapComponent,
    ResearchNodeDetailsComponent,
    ResearchSlotStripComponent,
    ResearchScienceRecordsComponent,
  ],
  providers: [ResearchHubFeedbackService],
  templateUrl: './research-hub.component.html',
  styleUrl: './research-hub.component.scss',
})
export class ResearchHubComponent implements OnDestroy {
  readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  readonly debug = inject(DebugService);
  private readonly techTreeService = inject(TechTreeService);
  readonly planetUnlock = inject(PlanetUnlockService);
  private readonly researchService = inject(ResearchService);
  private readonly eventBus = inject(EventBusService);
  private readonly feedback = inject(ResearchHubFeedbackService);
  private readonly destroyRef = inject(DestroyRef);
  readonly focusedNodeId = input<string | null>(null);
  readonly closed = output<void>();
  readonly focusHandled = output<void>();

  @ViewChild('closeBtn') private closeBtnRef?: ElementRef<HTMLButtonElement>;
  readonly layout = this.data.getResearchLayout();
  private readonly researchNodes = this.data.getAllResearchNodes();
  private readonly allNodesById = new Map<string, ResearchNode>(this.researchNodes.map((node) => [node.id, node]));
  readonly selectedNodeId = signal<string | null>(null);
  readonly recentlyCompletedIds = this.feedback.recentlyCompletedIds;
  readonly newlyAvailableIds = this.feedback.newlyAvailableIds;
  readonly pendingFork = this.gameState.pendingFork;
  readonly entries = computed<ResearchNodeEntry[]>(() => {
    return buildResearchHubEntries(
      this.researchNodes,
      this.gameState.completedTechs(),
      this.gameState.activeResearch(),
      this.gameState.gameYear(),
      this.techTreeService,
      this.gameState.mercuryMissionLaunched(),
    );
  });
  readonly entryMap = computed(() => new Map(this.entries().map((entry) => [entry.node.id, entry])));
  readonly mapNodes = computed(() => buildResearchMapNodes(this.layout, this.entryMap()));
  readonly mapLines = computed(() => buildResearchMapLines(this.mapNodes()));
  readonly selectedEntry = computed<ResearchNodeEntry | null>(() => {
    const selectedId = this.selectedNodeId();
    return selectedId ? this.entryMap().get(selectedId) ?? null : defaultResearchSelection(this.entries());
  });

  readonly selectedDetailsVm = computed(() => {
    const entry = this.selectedEntry();
    return entry ? this.buildDetailsViewModel(entry) : null;
  });

  readonly showScienceRecords = signal(false);

  constructor() {
    effect(() => {
      const nodeId = this.focusedNodeId();
      if (!nodeId) return;
      this.focusNode(nodeId);
    });

    effect(() => {
      if (this.selectedNodeId() !== null) return;
      const entry = defaultResearchSelection(this.entries());
      if (entry) this.selectedNodeId.set(entry.node.id);
    });

    this.eventBus.researchCompleted$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((nodeId) => {
        if (!this.entryMap().has(nodeId)) return;
        this.feedback.markCompleted(nodeId);
      });

    this.eventBus.techUnlocked$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ nodeId }) => this.feedback.markCompleted(nodeId));
    effect(() => {
      const revision = this.gameState.timelineRevision();
      const entries = this.entryMap();
      untracked(() => this.feedback.observeAvailability(revision, entries));
    });
    queueMicrotask(() => this.closeBtnRef?.nativeElement.focus());
  }

  ngOnDestroy(): void {
    this.feedback.destroy();
  }

  close(): void {
    this.closed.emit();
  }

  onNodeSelect(nodeId: string): void {
    this.showScienceRecords.set(false);
    const previousId = this.selectedNodeId();
    if (previousId && previousId !== nodeId) {
      this.feedback.acknowledgeNewNode(previousId);
    }
    this.selectedNodeId.set(nodeId);
  }

  onStartSelectedNode(nodeId: string): void {
    if (this.gameState.isPaused()) return;
    const entry = this.entryMap().get(nodeId);
    if (!entry || !this.researchService.canStartTechTrack(entry.node.id, entry.node.planet)) return;
    this.feedback.acknowledgeNewNode(nodeId);
    this.researchService.startTechTrack(entry.node.id, entry.node.planet);
  }

  onPauseSelectedNode(nodeId: string): void {
    if (this.gameState.isPaused()) return;
    this.researchService.pauseTrack(nodeId);
  }

  onResumeSelectedNode(nodeId: string): void {
    if (this.gameState.isPaused()) return;
    this.feedback.acknowledgeNewNode(nodeId);
    this.researchService.resumeTrack(nodeId);
  }

  focusNode(nodeId: string): void {
    if (this.entryMap().has(nodeId)) {
      this.onNodeSelect(nodeId);
    }
    this.focusHandled.emit();
  }

  private buildDetailsViewModel(entry: ResearchNodeEntry) {
    const paused = this.gameState.isPaused();
    const gates = this.techTreeService.getResearchGateChecks(entry.node);
    const timed = !entry.node.openingAction && !entry.node.automaticMilestone;
    const ready = timed && (entry.visibility === 'available' || entry.visibility === 'paused');
    const forkBlocked = timed && !!this.pendingFork() && (ready ||
      entry.visibility === 'locked' && this.gameState.mercuryMissionLaunched() && gates.every(gate => gate.met));
    const canOccupy = ready && !paused && !forkBlocked && this.researchService.canStartTechTrack(entry.node.id, entry.node.planet);
    const startBlockedReason = forkBlocked ? 'Resolve the current research decision first.'
      : paused && (ready || entry.visibility === 'running' || entry.node.openingAction && entry.visibility === 'available')
        ? 'Resume the game to continue.'
        : ready && !canOccupy && this.gameState.availableResearchSlots().length === 0 ? 'The research slot is occupied.' : undefined;
    return buildResearchDetailsViewModel({
      entry,
      allNodesById: this.allNodesById,
      gates,
      completedResearchYears: this.gameState.completedResearchYears(),
      layout: this.layout,
      lines: this.mapLines(),
      canStart: canOccupy && entry.visibility === 'available',
      canPause: !paused && entry.visibility === 'running',
      canResume: canOccupy && entry.visibility === 'paused',
      startBlockedReason,
      launchRevision: entry.node.openingAction && entry.visibility === 'available' && !paused
        ? this.gameState.timelineRevision() : null,
    });
  }

}
