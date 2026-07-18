import type { ResearchNode, ResearchTransfer } from '@app/core/models';
import {
  branchTag,
  planetLabel,
  prerequisitesFor,
  statusLabel,
} from './research-hub-presenter';
import type { ResearchNodeDetailsViewModel, ResearchNodeEntry } from './research-hub-view.model';

export interface ResearchDetailsInput {
  readonly entry: ResearchNodeEntry;
  readonly allNodesById: ReadonlyMap<string, ResearchNode>;
  readonly completedTechs: readonly string[];
  readonly completedResearchYears: Record<string, number>;
  readonly activeTransfers: readonly ResearchTransfer[];
  readonly activeTrackPaused?: boolean;
  readonly canStart: boolean;
  readonly canResume: boolean;
}

export function buildResearchDetailsViewModel(input: ResearchDetailsInput): ResearchNodeDetailsViewModel {
  const { entry } = input;
  const canPause = input.activeTrackPaused === false;
  return {
    entry,
    planetLabel: planetLabel(entry.node.planet),
    statusLabel: statusLabel(entry),
    branchTag: branchTag(entry.node, entry.visibility),
    prerequisites: prerequisitesFor(entry.node, input.allNodesById, input.completedTechs),
    activeTransfers: [...input.activeTransfers],
    completedYear: input.completedResearchYears[entry.node.id],
    canStart: input.canStart,
    canPause,
    canResume: input.canResume,
    startBlockedReason:
      entry.visibility === 'available' && !input.canStart
        ? 'All compatible research slots are currently occupied.'
        : undefined,
  };
}
