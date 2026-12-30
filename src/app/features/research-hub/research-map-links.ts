import { evaluateResearchGates } from '@app/core/systems/tech-unlock.rules';
import type { ResearchMapLine, ResearchMapNode, ResearchMapRelation } from './research-hub-view.model';

export function buildResearchMapLines(nodes: readonly ResearchMapNode[]): ResearchMapLine[] {
  const byId = new Map(nodes.map(node => [node.entry.node.id, node]));
  const lines = new Map<string, ResearchMapLine>();
  for (const target of nodes) {
    const node = target.entry.node;
    const add = (sourceId: string, kind: ResearchMapLine['kind']) => {
      const source = byId.get(sourceId);
      if (!source || source === target) return;
      const pair = `${sourceId}->${node.id}`;
      if (lines.has(pair)) return;
      lines.set(pair, { id: `${kind}:${pair}`, kind, fromNodeId: sourceId, toNodeId: node.id,
        fromX: source.x, fromY: source.y, toX: target.x, toY: target.y });
    };
    for (const gate of evaluateResearchGates(node, { completedTechs: [] })) {
      if (gate.kind === 'dyson-coverage') continue;
      const kind = gate.kind === 'knowledge' ? 'prerequisite'
        : gate.kind === 'alternative' ? 'alternative' : 'world';
      for (const id of gate.ids) {
        if (gate.kind === 'world' && !byId.get(id)?.entry.node.automaticMilestone) continue;
        add(id, kind);
      }
    }
    for (const influence of node.transfersFrom ?? []) add(influence.fromNodeId, 'influence');
  }
  return [...lines.values()];
}

export function relatedResearchNodes(lines: readonly ResearchMapLine[],
  selectedId: string | null): ReadonlyMap<string, ResearchMapRelation> {
  const relations = new Map<string, ResearchMapRelation>();
  if (!selectedId) return relations;
  for (const line of lines) {
    const incoming = line.toNodeId === selectedId;
    if (!incoming && line.fromNodeId !== selectedId) continue;
    const id = incoming ? line.fromNodeId : line.toNodeId;
    const relation = line.kind === 'influence' ? 'influence' : incoming ? 'prerequisite' : 'downstream';
    if (!relations.has(id) || relation !== 'influence') relations.set(id, relation);
  }
  relations.set(selectedId, 'selected');
  return relations;
}
