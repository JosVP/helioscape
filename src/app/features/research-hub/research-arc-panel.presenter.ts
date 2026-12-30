import type { ResearchArcDefinition, ResearchArcLogEntry } from '@app/core/models';
import type { ResearchArcPanelView, ResearchOutpostScienceView } from './research-hub-view.model';

export interface ResearchArcPanelInput {
  readonly arcs: readonly ResearchArcDefinition[];
  readonly completedTechs: readonly string[];
  readonly arcLog: Record<string, readonly ResearchArcLogEntry[]>;
  readonly milestoneYears: ReadonlyMap<string, number>;
  readonly outposts?: readonly ResearchOutpostScienceView[];
}

export function buildResearchArcPanelViews(input: ResearchArcPanelInput): ResearchArcPanelView[] {
  const completed = new Set([...input.completedTechs, ...input.milestoneYears.keys()]);
  return input.arcs
    .filter((arc) => arc.recordSource === 'outposts'
      ? !!input.outposts?.length : isArcAvailable(arc, completed, input.arcLog))
    .map((definition) => buildArcPanelView(definition, [
      ...(input.arcLog[definition.id] ?? []),
      ...definition.knownFindings.flatMap(finding => {
        const year = input.milestoneYears.get(finding.requirement.slice('node:'.length));
        return year === undefined ? [] : [{
          arcId: definition.id, findingId: finding.id, year, title: finding.title, summary: finding.requirement,
        }];
      }),
    ].sort((a, b) => a.year - b.year), definition.recordSource === 'outposts' ? input.outposts ?? [] : []));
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
  findings: readonly ResearchArcLogEntry[],
  outposts: readonly ResearchOutpostScienceView[],
): ResearchArcPanelView {
  const totalFindings = definition.totalFindings ?? definition.knownFindings.length;
  const isOngoing = definition.progressMode === 'ongoing' || definition.progressMode === undefined && definition.type === 'open';
  const progressPercent = isOngoing
    ? 0
    : totalFindings <= 0
      ? 100
      : Math.min(100, Math.round((findings.length / totalFindings) * 100));

  return {
    definition,
    findings: [...findings],
    progressPercent,
    progressText: definition.recordSource === 'outposts'
      ? `Operational · Ongoing · ${outposts.length} outposts · ${outposts.reduce((sum, outpost) =>
        sum + outpost.findings.filter(finding => finding.completedYear !== null).length, 0)} findings`
      : isOngoing ? `Ongoing, ${findings.length} findings` : `${findings.length} of ${totalFindings} findings`,
    isComplete: !isOngoing && findings.length >= totalFindings,
    isOngoing,
    outposts,
  };
}
