import type { ResearchLayoutData, ResearchNode } from '@app/core/models';

export function validateResearchLayout(layout: ResearchLayoutData, nodes: ReadonlyMap<string, ResearchNode>): void {
  if (!layout || !Number.isFinite(layout.hexSize) || layout.hexSize <= 0 ||
      !Number.isFinite(layout.hexGap) || layout.hexGap < 0 ||
      !Array.isArray(layout.clusters) || !layout.clusters.length ||
      !Array.isArray(layout.bands) || layout.bands.length !== 3 ||
      !Array.isArray(layout.nodes)) invalid('malformed structure');

  const clusters = new Set<string>();
  for (const cluster of layout.clusters) {
    if (!cluster || typeof cluster.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(cluster.id) ||
        clusters.has(cluster.id) || !hasLabel(cluster.displayName) ||
        !Number.isFinite(cluster.anchor?.q) || !Number.isFinite(cluster.anchor?.r)) invalid('invalid cluster');
    clusters.add(cluster.id);
  }
  for (const [index, band] of layout.bands.entries()) {
    if (!band || band.tier !== index + 1 || !hasLabel(band.displayName) ||
        !Number.isFinite(band.startR) || index > 0 && band.startR <= layout.bands[index - 1].startR) {
      invalid('invalid tier band');
    }
  }

  const coordinates = new Set<string>();
  const placed = new Set<string>();
  for (const item of layout.nodes) {
    const node = item && nodes.get(item.nodeId);
    if (!node || placed.has(item.nodeId) || !clusters.has(item.clusterId) ||
        !Number.isFinite(item.q) || !Number.isFinite(item.r)) invalid('invalid node or cluster membership');
    const coordinate = `${item.q},${item.r}`;
    if (coordinates.has(coordinate)) invalid(`node collision at ${coordinate}`);
    if (item.outcomeKind !== undefined && (node.openingAction || node.automaticMilestone ||
        !['capability', 'applied', 'culture-discovery'].includes(item.outcomeKind))) invalid('invalid outcome type');
    coordinates.add(coordinate);
    placed.add(item.nodeId);
  }
  if (placed.size !== nodes.size) invalid('layout does not match catalogue');
}

function hasLabel(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function invalid(reason: string): never {
  throw new Error(`Invalid research catalogue: research layout ${reason}`);
}
