import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { ResearchSlotView } from '@app/core/models';
import { isTimedResearchNode } from '@app/core/models/research-track.model';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { RESEARCH_SLOT } from '@app/core/services/game-state/research-state.selectors';

@Component({
  selector: 'app-research-slot-strip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './research-slot-strip.component.html',
  styleUrl: './research-slot-strip.component.scss',
})
export class ResearchSlotStripComponent {
  private readonly state = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly events = inject(EventBusService);

  readonly slotView = computed<ResearchSlotView>(() => {
    const active = this.state.activeResearch().find(track => !track.isPaused);
    const entry = active && this.data.getResearchNode(active.trackId);
    const node = isTimedResearchNode(entry) ? entry : undefined;
    const year = this.state.gameYear();
    const elapsed = active ? active.elapsedBeforeStart + year - active.startYear : 0;
    return {
      displayName: RESEARCH_SLOT.displayName,
      activeNodeId: active?.trackId ?? null,
      activeNodeName: node?.displayName ?? null,
      progressPercent: node ? node.durationYears > 0
        ? Math.min(100, Math.round(elapsed * 100 / node.durationYears)) : 100 : 0,
      etaYear: node ? year + Math.max(0, node.durationYears - elapsed) : null,
    };
  });

  openHub(nodeId: string | null = null): void {
    this.events.researchHubFocusRequested$.next(nodeId ? { nodeId } : {});
  }
}
