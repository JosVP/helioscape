import type { ResearchArcDefinition, ResearchArcLogEntry, ResearchNode } from '@app/core/models';

/** UI-only status for a research node in the Research Hub. */
export type NodeVisibility = 'completed' | 'running' | 'paused' | 'available' | 'locked' | 'post_v1';

export interface ResearchNodeEntry {
  readonly node: ResearchNode;
  readonly visibility: NodeVisibility;
  readonly progressPercent?: number;
  readonly etaYear?: number;
  readonly isPaused?: boolean;
  readonly milestoneYear?: number;
}

export interface ResearchMapNode {
  readonly entry: ResearchNodeEntry;
  readonly x: number;
  readonly y: number;
  readonly clusterId: string;
  readonly isKeystone: boolean;
}

export type ResearchMapLineKind = 'prerequisite' | 'alternative' | 'world' | 'influence';
export type ResearchMapRelation = 'selected' | 'prerequisite' | 'downstream' | 'influence';

export interface ResearchMapLine {
  readonly id: string;
  readonly kind: ResearchMapLineKind;
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
}

export interface ResearchNodeLink {
  readonly id: string;
  readonly label: string;
}

export interface ResearchInfluenceLink extends ResearchNodeLink {
  readonly reason: string;
}

export interface ResearchPrerequisiteView {
  readonly id: string;
  readonly label: string;
  readonly met: boolean;
  readonly kind: 'knowledge' | 'alternative' | 'world';
  readonly links: readonly ResearchNodeLink[];
}

export interface ResearchNodeDetailsViewModel {
  readonly entry: ResearchNodeEntry;
  readonly planetLabel: string;
  readonly clusterLabel?: string;
  readonly bandLabel?: string;
  readonly outcomeLabel?: string;
  readonly statusLabel: string;
  readonly branchTag: 'naturalist' | 'architect' | null;
  readonly prerequisites: ResearchPrerequisiteView[];
  readonly downstream: readonly ResearchNodeLink[];
  readonly influences: readonly ResearchInfluenceLink[];
  readonly completedYear?: number;
  readonly canStart: boolean;
  readonly canPause: boolean;
  readonly canResume: boolean;
  readonly launchRevision?: number | null;
  readonly startBlockedReason?: string;
}

export interface ResearchArcPanelView {
  readonly definition: ResearchArcDefinition;
  readonly findings: ResearchArcLogEntry[];
  readonly progressPercent: number;
  readonly progressText: string;
  readonly isComplete: boolean;
  readonly isOngoing: boolean;
  readonly outposts: readonly ResearchOutpostScienceView[];
}

export interface ResearchOutpostScienceFinding {
  readonly id: string;
  readonly title: string;
  readonly dueYear: number;
  readonly completedYear: number | null;
}

export interface ResearchOutpostScienceView {
  readonly id: string;
  readonly name: string;
  readonly planetLabel: string;
  readonly siteLabel: string;
  readonly staff: number;
  readonly establishedYear: number;
  readonly operatingYears: number;
  readonly findings: readonly ResearchOutpostScienceFinding[];
  readonly purpose: 'poc';
  readonly notice: string;
}
