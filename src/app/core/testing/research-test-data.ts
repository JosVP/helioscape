import type { ResearchArcDefinition, ResearchNode } from '@app/core/models';
import researchNodes from '../../../../public/data/research-tracks.json';
import researchArcs from '../../../../public/data/research-arcs.json';

const nodes: readonly ResearchNode[] = researchNodes as ResearchNode[];
const arcs: readonly ResearchArcDefinition[] = researchArcs as ResearchArcDefinition[];

export const researchTestData = {
  getResearchNode: (id: string) => nodes.find(node => node.id === id),
  getResearchArc: (id: string) => arcs.find(arc => arc.id === id),
};
