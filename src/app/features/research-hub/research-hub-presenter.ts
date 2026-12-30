import type { ActiveResearchTrack, ResearchLayoutData, ResearchNode } from '@app/core/models';
import { axialToPixel } from '@app/shared/utils/hex-grid.utils';
import type {
  NodeVisibility,
  ResearchMapNode,
  ResearchNodeEntry,
} from './research-hub-view.model';

export interface ResearchNodeEntryInput {
  readonly node: ResearchNode;
  readonly visibility: NodeVisibility;
  readonly activeTrack?: ActiveResearchTrack;
  readonly currentYear: number;
}

const PLANET_LABELS: Record<string, string> = {
  earth: 'Earth',
  moon: 'Moon',
  mercury: 'Mercury',
  mars: 'Mars',
  venus: 'Venus',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  europa: 'Europa',
  enceladus: 'Enceladus',
};

export function buildResearchNodeEntry(input: ResearchNodeEntryInput): ResearchNodeEntry {
  const { node, visibility, activeTrack, currentYear } = input;
  let progressPercent: number | undefined;
  let etaYear: number | undefined;

  if (!node.openingAction && !node.automaticMilestone && (visibility === 'running' || visibility === 'paused') && activeTrack) {
    const elapsed = activeTrack.elapsedBeforeStart + (activeTrack.isPaused ? 0 : currentYear - activeTrack.startYear);
    progressPercent = node.durationYears <= 0 ? 100 : Math.min(100, Math.round((elapsed / node.durationYears) * 100));
    if (!activeTrack.isPaused) etaYear = currentYear + Math.max(0, node.durationYears - elapsed);
  }

  return { node, visibility, progressPercent, etaYear, isPaused: activeTrack?.isPaused };
}

export function defaultResearchSelection(entries: readonly ResearchNodeEntry[]): ResearchNodeEntry | null {
  return (
    entries.find((entry) => entry.node.openingAction && entry.visibility === 'available') ??
    entries.find((entry) => entry.visibility === 'running') ??
    entries.find((entry) => entry.visibility === 'available') ??
    entries[0] ??
    null
  );
}

export function researchNodeVisibility(
  node: ResearchNode,
  completed: readonly string[],
  isActive: boolean,
  isPaused: boolean,
  canUnlock: boolean
): NodeVisibility {
  if (node.postV1) return 'post_v1';
  if (completed.includes(node.id)) return 'completed';
  if (isActive) return isPaused ? 'paused' : 'running';
  return canUnlock ? 'available' : 'locked';
}

export function buildResearchMapNodes(
  layout: ResearchLayoutData,
  entries: ReadonlyMap<string, ResearchNodeEntry>
): ResearchMapNode[] {
  return layout.nodes
    .map((layoutNode): ResearchMapNode | null => {
      const entry = entries.get(layoutNode.nodeId);
      if (!entry) return null;
      const point = axialToPixel(layoutNode.q, layoutNode.r, layout.hexSize, layout.hexGap);
      return {
        entry,
        x: point.x,
        y: point.y,
        clusterId: layoutNode.clusterId,
        isKeystone: entry.node.openingAction === true,
      };
    })
    .filter((node): node is ResearchMapNode => node !== null);
}

export function planetLabel(planetId: string): string {
  return PLANET_LABELS[planetId] ?? planetId;
}

export function statusLabel(entry: ResearchNodeEntry): string {
  if (entry.node.openingAction) return entry.visibility === 'completed' ? 'Launched' : 'Ready for launch';
  if (entry.node.automaticMilestone) return entry.visibility === 'completed' ? 'Achieved' : 'Awaiting planet progress';
  switch (entry.visibility) {
    case 'available':
      return 'Available';
    case 'completed':
      return 'Completed';
    case 'locked':
      return 'Locked';
    case 'running':
      return 'In progress';
    case 'paused':
      return 'Paused';
    case 'post_v1':
      return 'Future research';
  }
}

export function branchTag(node: ResearchNode, visibility: NodeVisibility): 'naturalist' | 'architect' | null {
  if (visibility === 'locked') return null;
  const tagEffect = node.effects.find((effect) => effect.type === 'tag_decision');
  return tagEffect?.type === 'tag_decision' ? tagEffect.tag : null;
}
