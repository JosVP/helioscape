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
): ResearchNodeEntry[] {
  return nodes.map((node) => {
    const activeTrack = activeResearch.find((track) => track.trackId === node.id);
    const visibility = researchNodeVisibility(
      node,
      completed,
      activeTrack !== undefined,
      activeTrack?.isPaused ?? false,
      techTreeService.canUnlock(node.planet, node.id),
    );
    return buildResearchNodeEntry({ node, visibility, activeTrack, currentYear });
  });
}
