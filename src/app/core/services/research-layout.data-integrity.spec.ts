import { describe, expect, it } from 'vitest';
import layout from '../../../../public/data/research-layout.json';
import researchNodes from '../../../../public/data/research-tracks.json';
import type { ResearchLayoutData, ResearchNode } from '@app/core/models';

const typedLayout = layout as ResearchLayoutData;
const typedResearchNodes = researchNodes as ResearchNode[];

describe('research layout data integrity', () => {
  it('has one authored layout entry for every research node', () => {
    const researchNodeIds = new Set(typedResearchNodes.map((node) => node.id));
    const layoutNodeIds = new Set(typedLayout.nodes.map((node) => node.nodeId));

    expect(layoutNodeIds.size).toBe(typedLayout.nodes.length);
    expect(layoutNodeIds).toEqual(researchNodeIds);
  });

  it('does not place two nodes on the same axial coordinate', () => {
    const coordinates = typedLayout.nodes.map((node) => `${node.q},${node.r}`);

    expect(new Set(coordinates).size).toBe(coordinates.length);
  });

  it('places each node in a named cluster and its tier band, and classifies timed projects', () => {
    const clusters = new Set(typedLayout.clusters.map(cluster => cluster.id));

    for (const node of typedResearchNodes) {
      const placement = typedLayout.nodes.find(item => item.nodeId === node.id);
      if (!placement) throw new Error(`Missing placement for ${node.id}`);
      expect(clusters.has(placement.clusterId), node.id).toBe(true);
      expect(typedLayout.bands.filter(band => band.startR <= placement.r).at(-1)?.tier, node.id).toBe(node.tier);
      if (!node.openingAction && !node.automaticMilestone) expect(placement.outcomeKind, node.id).toBeDefined();
    }
  });
});