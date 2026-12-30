import type { ResearchLayoutData, ResearchNode, ResearchOutcomeKind } from '@app/core/models';
import type { ResearchGateCheck } from '@app/core/systems/tech-unlock.rules';
import {
  branchTag,
  planetLabel,
  statusLabel,
} from './research-hub-presenter';
import type { ResearchMapLine, ResearchNodeDetailsViewModel, ResearchNodeEntry, ResearchPrerequisiteView } from './research-hub-view.model';

export interface ResearchDetailsInput {
  readonly entry: ResearchNodeEntry;
  readonly allNodesById: ReadonlyMap<string, ResearchNode>;
  readonly gates: readonly ResearchGateCheck[];
  readonly completedResearchYears: Record<string, number>;
  readonly layout: ResearchLayoutData;
  readonly lines: readonly ResearchMapLine[];
  readonly canStart: boolean;
  readonly canPause: boolean;
  readonly canResume: boolean;
  readonly launchRevision: number | null;
  readonly startBlockedReason?: string;
}

const OUTCOME_LABELS: Record<ResearchOutcomeKind, string> = {
  capability: 'Capability',
  applied: 'Applied Improvement',
  'culture-discovery': 'Culture or Discovery',
};

export function buildResearchDetailsViewModel(input: ResearchDetailsInput): ResearchNodeDetailsViewModel {
  const { entry, layout } = input;
  const { node } = entry;
  const placement = layout.nodes.find(item => item.nodeId === node.id);
  return {
    entry,
    planetLabel: planetLabel(node.planet),
    clusterLabel: layout.clusters.find(cluster => cluster.id === placement?.clusterId)?.displayName,
    bandLabel: layout.bands.find(band => band.tier === node.tier)?.displayName,
    outcomeLabel: placement?.outcomeKind ? OUTCOME_LABELS[placement.outcomeKind] : undefined,
    statusLabel: statusLabel(entry),
    branchTag: branchTag(node, entry.visibility),
    prerequisites: prerequisitesFor(node, input.allNodesById, input.gates),
    downstream: input.lines.flatMap(line => {
      const next = input.allNodesById.get(line.toNodeId);
      return line.kind !== 'influence' && line.fromNodeId === node.id && next
        ? [{ id: next.id, label: next.displayName }] : [];
    }),
    influences: input.lines.flatMap(line => {
      if (line.kind !== 'influence' || line.toNodeId !== node.id) return [];
      const source = input.allNodesById.get(line.fromNodeId);
      const influence = node.transfersFrom?.find(item => item.fromNodeId === line.fromNodeId);
      return source && influence ? [{ id: source.id, label: source.displayName, reason: influence.reason }] : [];
    }),
    completedYear: entry.milestoneYear ?? input.completedResearchYears[node.id],
    canStart: input.canStart,
    canPause: input.canPause,
    canResume: input.canResume,
    launchRevision: input.launchRevision,
    startBlockedReason: input.startBlockedReason,
  };
}

export function prerequisitesFor(node: ResearchNode, allNodes: ReadonlyMap<string, ResearchNode>,
  gates: readonly ResearchGateCheck[]): ResearchPrerequisiteView[] {
  return gates.map(gate => {
    const links = gate.ids.flatMap(id => {
      const source = allNodes.get(id);
      return source && gate.kind !== 'dyson-coverage' && (gate.kind !== 'world' || source.automaticMilestone)
        ? [{ id, label: source.displayName }] : [];
    });
    const worldLabel = gate.ids[0] === 'first_era_complete' ? 'First Era Complete'
      : gate.ids[0] === 'venus_terminator_propulsion_failure' ? 'Experience a Terminator propulsion failure'
      : node.unlockCondition;
    return {
      id: `${gate.kind}:${gate.ids.join('|')}`,
      kind: gate.kind === 'knowledge' || gate.kind === 'alternative' ? gate.kind : 'world',
      label: gate.kind === 'dyson-coverage' ? `Reach ${gate.requiredPercent}% Dyson coverage`
        : links.length ? links.map(link => link.label).join(' or ') : worldLabel,
      met: gate.met,
      links,
    };
  });
}
