import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TechTreeService } from '@app/core/systems/tech-tree.service';
import { ResearchArcProgressPanelComponent } from './research-arc-progress-panel/research-arc-progress-panel.component';
import { buildResearchArcPanelViews } from './research-arc-panel.presenter';
import { buildResearchOutpostRoster } from './research-outpost-roster.presenter';

@Component({
  selector: 'app-research-science-records',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResearchArcProgressPanelComponent],
  templateUrl: './research-science-records.component.html',
  styleUrl: './research-science-records.component.scss',
})
export class ResearchScienceRecordsComponent {
  private readonly data = inject(DataService);
  private readonly state = inject(GameStateService);
  private readonly tree = inject(TechTreeService);
  readonly arcs = computed(() => buildResearchArcPanelViews({
    arcs: this.data.getAllResearchArcs(),
    completedTechs: this.state.completedTechs(),
    arcLog: this.state.arcLog(),
    milestoneYears: new Map(this.data.getAllResearchNodes().flatMap(node => {
      if (!node.automaticMilestone) return [];
      const year = this.tree.getWorldMilestoneYear(node.id);
      return year === undefined ? [] : [[node.id, year]];
    })),
    outposts: buildResearchOutpostRoster(this.state.colonization(), this.data, this.state.gameYear()),
  }));
}
