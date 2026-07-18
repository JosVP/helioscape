import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ResearchNode } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ResearchArcService } from '@app/core/systems/research-arc.service';
import { ResearchService } from '@app/core/systems/research.service';
import { TechTreeService } from '@app/core/systems/tech-tree.service';
import { ResearchSlotStripComponent } from '@app/shared/components/research-slot-strip/research-slot-strip.component';
import { ForkChoiceModalComponent } from './fork-choice-modal/fork-choice-modal.component';
import { buildResearchDetailsViewModel } from './research-hub-details.presenter';
import { ResearchHubFeedbackService } from './research-hub-feedback.service';
import {
  buildResearchArcPanelViews,
  buildResearchMapLines,
  buildResearchMapNodes,
  defaultResearchSelection,
} from './research-hub-presenter';
import { buildResearchHubEntries } from './research-hub-entries';
import { ResearchArcProgressPanelComponent } from './research-arc-progress-panel/research-arc-progress-panel.component';
import { ResearchHexMapComponent } from './research-hex-map/research-hex-map.component';
import type { ResearchArcPanelView, ResearchNodeEntry } from './research-hub-view.model';
import { ResearchNodeDetailsComponent } from './research-node-details/research-node-details.component';

@Component({
  selector: 'app-research-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ForkChoiceModalComponent,
    ResearchArcProgressPanelComponent,
    ResearchHexMapComponent,
    ResearchNodeDetailsComponent,
    ResearchSlotStripComponent,
  ],
  providers: [ResearchHubFeedbackService],
  templateUrl: './research-hub.component.html',
  styleUrl: './research-hub.component.scss',
})
export class ResearchHubComponent implements OnDestroy {
  readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly techTreeService = inject(TechTreeService);
  private readonly researchService = inject(ResearchService);
  private readonly researchArcService = inject(ResearchArcService);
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
  readonly showForkModal = computed(() => this.pendingFork() !== null);

  readonly entries = computed<ResearchNodeEntry[]>(() => {
    return buildResearchHubEntries(
      this.researchNodes,
      this.gameState.completedTechs(),
      this.gameState.activeResearch(),
      this.gameState.gameYear(),
      this.techTreeService,
    );
  });

  readonly entryMap = computed(() => new Map(this.entries().map((entry) => [entry.node.id, entry])));

  readonly mapNodes = computed(() => buildResearchMapNodes(this.layout, this.entryMap()));

  readonly mapLines = computed(() => buildResearchMapLines(this.mapNodes()));

  readonly selectedEntry = computed<ResearchNodeEntry | null>(() => {
    const selectedId = this.selectedNodeId();
    if (selectedId) return this.entryMap().get(selectedId) ?? null;
    return defaultResearchSelection(this.entries());
  });

  readonly selectedDetailsVm = computed(() => {
    const entry = this.selectedEntry();
    return entry ? this.buildDetailsViewModel(entry) : null;
  });

  readonly arcPanelViews = computed<ResearchArcPanelView[]>(() => this.buildArcPanelViews());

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
      .subscribe(({ nodeId }) => {
        this.feedback.markCompleted(nodeId);
        this.feedback.captureRevealFeedback(nodeId, this.entryMap());
      });

    queueMicrotask(() => {
      this.feedback.seedSnapshot(this.entryMap());
      this.closeBtnRef?.nativeElement.focus();
    });
  }

  ngOnDestroy(): void {
    this.feedback.destroy();
  }

  close(): void {
    if (this.gameState.isPaused()) return;
    this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.gameState.isPaused()) return;
    this.close();
  }

  onNodeSelect(nodeId: string): void {
    if (this.gameState.isPaused()) return;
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
    if (this.gameState.isPaused()) return;
    if (this.entryMap().has(nodeId)) {
      this.onNodeSelect(nodeId);
    }
    this.focusHandled.emit();
  }

  private buildDetailsViewModel(entry: ResearchNodeEntry) {
    const activeTrack = this.gameState.activeResearch().find((track) => track.trackId === entry.node.id);
    const canStart = entry.visibility === 'available' && this.researchService.canStartTechTrack(entry.node.id, entry.node.planet);
    const canResume = entry.visibility === 'paused' && this.gameState.availableResearchSlots().length > 0;
    const activeTransfers = this.researchArcService.getActiveTransfersForNode(entry.node.id);

    return buildResearchDetailsViewModel({
      entry,
      allNodesById: this.allNodesById,
      completedTechs: this.gameState.completedTechs(),
      completedResearchYears: this.gameState.completedResearchYears(),
      activeTransfers,
      activeTrackPaused: activeTrack?.isPaused,
      canStart,
      canResume,
    });
  }

  private buildArcPanelViews(): ResearchArcPanelView[] {
    return buildResearchArcPanelViews({
      arcs: this.data.getAllResearchArcs(),
      completedTechs: this.gameState.completedTechs(),
      arcLog: this.gameState.arcLog(),
    });
  }
}
