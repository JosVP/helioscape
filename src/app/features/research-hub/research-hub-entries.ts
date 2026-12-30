import type { ActiveResearchTrack, ResearchNode } from '@app/core/models';
import type { TechTreeService } from '@app/core/systems/tech-tree.service';
import { buildResearchNodeEntry, researchNodeVisibility } from './research-hub-presenter';
import type { ResearchNodeEntry } from './research-hub-view.model';

export function buildResearchHubEntries(
  nodes: readonly ResearchNode[],
  completed: readonly string[],
  activeResearch: readonly ActiveResearchTrack[],
  currentYear: number,
  techTreeService: TechTreeService,
  missionLaunched: boolean,
): ResearchNodeEntry[] {
  return nodes.map((node) => {
    if (node.openingAction) return { node, visibility: missionLaunched ? 'completed' : 'available' };
    if (node.automaticMilestone) {
      const milestoneYear = techTreeService.getWorldMilestoneYear(node.id);
      return { node, milestoneYear, visibility: milestoneYear === undefined ? 'locked' : 'completed' };
    }
    const activeTrack = activeResearch.find((track) => track.trackId === node.id);
    const visibility = researchNodeVisibility(
      node,
      completed,
      activeTrack !== undefined,
      activeTrack?.isPaused ?? false,
      missionLaunched && techTreeService.canUnlock(node.planet, node.id),
    );
    return buildResearchNodeEntry({ node, visibility, activeTrack, currentYear });
  });
}
