import type { ResearchArcDefinition, ResearchArcLogEntry } from '@app/core/models';
import type { ResearchArcPanelView } from './research-hub-view.model';

export interface ResearchArcPanelInput {
  readonly arcs: readonly ResearchArcDefinition[];
  readonly completedTechs: readonly string[];
  readonly arcLog: Record<string, readonly ResearchArcLogEntry[]>;
}

export function buildResearchArcPanelViews(input: ResearchArcPanelInput): ResearchArcPanelView[] {
  const completed = new Set(input.completedTechs);
  return input.arcs
    .filter((arc) => isArcAvailable(arc, completed, input.arcLog))
    .map((definition) => buildArcPanelView(definition, input.arcLog[definition.id] ?? []));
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
