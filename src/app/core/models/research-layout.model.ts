export interface ResearchLayoutData {
  readonly hexSize: number;
  readonly hexGap: number;
  readonly clusters: readonly ResearchLayoutCluster[];
  readonly bands: readonly ResearchLayoutBand[];
  readonly nodes: ResearchLayoutNode[];
}

export interface ResearchLayoutCluster {
  readonly id: string;
  readonly displayName: string;
  readonly anchor: ResearchAxialCoord;
}

export interface ResearchLayoutBand {
  readonly tier: 1 | 2 | 3;
  readonly displayName: string;
  readonly startR: number;
}

export type ResearchOutcomeKind = 'capability' | 'applied' | 'culture-discovery';

export interface ResearchLayoutNode {
  readonly nodeId: string;
  readonly q: number;
  readonly r: number;
  readonly clusterId: string;
  readonly outcomeKind?: ResearchOutcomeKind;
}

export interface ResearchAxialCoord {
  readonly q: number;
  readonly r: number;
}

export interface ResearchPixelPoint {
  readonly x: number;
  readonly y: number;
}

export type ResearchHexSide = 'top' | 'upper-right' | 'lower-right' | 'bottom' | 'lower-left' | 'upper-left';