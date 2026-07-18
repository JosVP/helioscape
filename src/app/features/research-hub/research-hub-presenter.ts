import type { ActiveResearchTrack, ResearchArcDefinition, ResearchArcLogEntry, ResearchNode } from '@app/core/models';
import { axialToPixel } from '@app/shared/utils/hex-grid.utils';
import type {
  NodeVisibility,
  ResearchArcPanelView,
  ResearchMapLine,
  ResearchMapNode,
  ResearchNodeEntry,
  ResearchPrerequisiteView,
} from './research-hub-view.model';

interface ResearchLayoutNode {
  readonly nodeId: string;
  readonly q: number;
  readonly r: number;
  readonly region: string;
}

interface ResearchLayoutView {
  readonly hexSize: number;
  readonly hexGap: number;
  readonly nodes: readonly ResearchLayoutNode[];
}

export interface ResearchNodeEntryInput {
  readonly node: ResearchNode;
  readonly visibility: NodeVisibility;
  readonly activeTrack?: ActiveResearchTrack;
  readonly currentYear: number;
}

export interface ResearchArcPanelInput {
  readonly arcs: readonly ResearchArcDefinition[];
  readonly completedTechs: readonly string[];
  readonly arcLog: Record<string, readonly ResearchArcLogEntry[]>;
}

const PLANET_LABELS: Record<string, string> = {
  earth: 'Earth',
  moon: 'Moon',
  mercury: 'Mercury',
  mars: 'Mars',
  venus: 'Venus',
};

export function buildResearchNodeEntry(input: ResearchNodeEntryInput): ResearchNodeEntry {
  const { node, visibility, activeTrack, currentYear } = input;
  let progressPercent: number | undefined;
  let etaYear: number | undefined;

  if ((visibility === 'running' || visibility === 'paused') && activeTrack) {
    const elapsed = activeTrack.elapsedBeforeStart + (activeTrack.isPaused ? 0 : currentYear - activeTrack.startYear);
    progressPercent = node.durationYears <= 0 ? 100 : Math.min(100, Math.round((elapsed / node.durationYears) * 100));
    if (!activeTrack.isPaused) etaYear = currentYear + Math.max(0, node.durationYears - elapsed);
  }

  return { node, visibility, progressPercent, etaYear, isPaused: activeTrack?.isPaused };
}

export function defaultResearchSelection(entries: readonly ResearchNodeEntry[]): ResearchNodeEntry | null {
  return (
    entries.find((entry) => entry.node.id === 'earth_launch_mercury_mission') ??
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
  layout: ResearchLayoutView,
  entries: ReadonlyMap<string, ResearchNodeEntry>
): ResearchMapNode[] {
  return layout.nodes
    .map((layoutNode): ResearchMapNode | null => {
      const entry = entries.get(layoutNode.nodeId);
      if (!entry) return null;
      const point = axialToPixel(layoutNode.q, layoutNode.r, layout.hexSize, layout.hexGap);
      return { entry, x: point.x, y: point.y, region: layoutNode.region };
    })
    .filter((node): node is ResearchMapNode => node !== null);
}

export function buildResearchMapLines(nodes: readonly ResearchMapNode[]): ResearchMapLine[] {
  const byId = new Map(nodes.map((node) => [node.entry.node.id, node]));
  const lines: ResearchMapLine[] = [];

  for (const target of nodes) {
    for (const prereqId of target.entry.node.prerequisites) pushLine(lines, byId, prereqId, target, 'prerequisite');
    for (const prereqId of target.entry.node.spilloverPrerequisites) pushLine(lines, byId, prereqId, target, 'spillover');
    for (const transfer of target.entry.node.transfersFrom ?? []) pushLine(lines, byId, transfer.fromNodeId, target, 'transfer');
  }

  return lines;
}

export function planetLabel(planetId: string): string {
  return PLANET_LABELS[planetId] ?? planetId;
}

export function statusLabel(entry: ResearchNodeEntry): string {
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

export function prerequisitesFor(
  node: ResearchNode,
  allNodesById: ReadonlyMap<string, ResearchNode>,
  completedTechs: readonly string[]
): ResearchPrerequisiteView[] {
  const toEntry = (id: string, isSpillover: boolean): ResearchPrerequisiteView => ({
    id,
    label: allNodesById.get(id)?.displayName ?? id,
    met: completedTechs.includes(id),
    isSpillover,
  });

  return [
    ...node.prerequisites.map((id) => toEntry(id, false)),
    ...node.spilloverPrerequisites.map((id) => toEntry(id, true)),
  ];
}

export function buildResearchArcPanelViews(input: ResearchArcPanelInput): ResearchArcPanelView[] {
  const completed = new Set(input.completedTechs);
  return input.arcs
    .filter((arc) => isArcAvailable(arc, completed, input.arcLog))
    .map((definition) => buildArcPanelView(definition, input.arcLog[definition.id] ?? []));
}

function pushLine(
  lines: ResearchMapLine[],
  byId: ReadonlyMap<string, ResearchMapNode>,
  sourceId: string,
  target: ResearchMapNode,
  kind: ResearchMapLine['kind']
): void {
  const source = byId.get(sourceId);
  if (!source) return;
  lines.push({
    id: `${kind}:${sourceId}->${target.entry.node.id}`,
    kind,
    fromNodeId: sourceId,
    toNodeId: target.entry.node.id,
    fromX: source.x,
    fromY: source.y,
    toX: target.x,
    toY: target.y,
    planetId: source.entry.node.planet,
  });
}

function isArcAvailable(
  arc: ResearchArcDefinition,
  completed: ReadonlySet<string>,
  arcLog: Record<string, readonly ResearchArcLogEntry[]>
): boolean {
  if ((arcLog[arc.id]?.length ?? 0) > 0) return true;
  return (arc.unlockNodeIds ?? arc.nodeIds).some((nodeId) => completed.has(nodeId));
}

function buildArcPanelView(
  definition: ResearchArcDefinition,
  findings: readonly ResearchArcLogEntry[]
): ResearchArcPanelView {
  const totalFindings = definition.totalFindings ?? definition.knownFindings.length;
  const isOngoing = (definition.progressMode ?? definition.type) === 'ongoing';
  const progressPercent = isOngoing
    ? 100
    : totalFindings <= 0
      ? 100
      : Math.min(100, Math.round((findings.length / totalFindings) * 100));

  return {
    definition,
    findings: [...findings],
    progressPercent,
    progressText: isOngoing ? `Ongoing, ${findings.length} findings` : `${findings.length} of ${totalFindings} findings`,
    isComplete: !isOngoing && findings.length >= totalFindings,
  };
}
