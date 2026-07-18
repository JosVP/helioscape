import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { ResearchNode } from '@app/core/models';
import type { NodeVisibility, ResearchNodeEntry } from './research-hub-view.model';

type NodeVisibilitySnapshot = ReadonlyMap<string, NodeVisibility>;

@Injectable()
export class ResearchHubFeedbackService {
  readonly recentlyCompletedIds = signal<ReadonlySet<string>>(new Set());
  readonly newlyAvailableIds = signal<ReadonlySet<string>>(new Set());

  private readonly transientFeedbackDurationMs = 2000;
  private readonly completionFeedbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly revealFeedbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private lastVisibleSnapshot = new Map<string, NodeVisibility>();

  seedSnapshot(entries: ReadonlyMap<string, ResearchNodeEntry>): void {
    this.lastVisibleSnapshot = this.visibleStateSnapshot(entries);
  }

  markCompleted(nodeId: string): void {
    this.markTransient(this.recentlyCompletedIds, this.completionFeedbackTimers, [nodeId]);
  }

  captureRevealFeedback(completedNodeId: string, entries: ReadonlyMap<string, ResearchNodeEntry>): void {
    const previous = this.lastVisibleSnapshot;
    const revealedIds: string[] = [];

    for (const [nodeId, entry] of entries) {
      if (nodeId === completedNodeId) continue;
      if (!hasPreviewPrerequisite(entry.node, completedNodeId)) continue;
      const previousVisibility = previous.get(nodeId) ?? null;
      if (visibilityRank(entry.visibility) > visibilityRank(previousVisibility)) revealedIds.push(nodeId);
    }

    this.markTransient(this.newlyAvailableIds, this.revealFeedbackTimers, revealedIds);
    this.lastVisibleSnapshot = this.visibleStateSnapshot(entries);
  }

  acknowledgeNewNode(nodeId: string): void {
    this.newlyAvailableIds.update((current) => {
      if (!current.has(nodeId)) return current;
      const next = new Set(current);
      next.delete(nodeId);
      return next;
    });
  }

  destroy(): void {
    this.clearTransientTimers(this.completionFeedbackTimers);
    this.clearTransientTimers(this.revealFeedbackTimers);
  }

  private visibleStateSnapshot(entries: ReadonlyMap<string, ResearchNodeEntry>): Map<string, NodeVisibility> {
    return new Map([...entries].map(([nodeId, entry]) => [nodeId, entry.visibility]));
  }

  private markTransient(
    state: WritableSignal<ReadonlySet<string>>,
    timers: Map<string, ReturnType<typeof setTimeout>>,
    nodeIds: readonly string[]
  ): void {
    if (nodeIds.length === 0) return;
    state.update((current) => new Set([...current, ...nodeIds]));
    for (const nodeId of nodeIds) {
      const existingTimer = timers.get(nodeId);
      if (existingTimer) clearTimeout(existingTimer);
      const handle = setTimeout(() => {
        state.update((current) => {
          const next = new Set(current);
          next.delete(nodeId);
          return next;
        });
        timers.delete(nodeId);
      }, this.transientFeedbackDurationMs);
      timers.set(nodeId, handle);
    }
  }

  private clearTransientTimers(timers: Map<string, ReturnType<typeof setTimeout>>): void {
    for (const handle of timers.values()) clearTimeout(handle);
    timers.clear();
  }
}

function hasPreviewPrerequisite(node: ResearchNode, completedNodeId: string): boolean {
  return [...node.prerequisites, ...node.spilloverPrerequisites].includes(completedNodeId);
}

function visibilityRank(visibility: NodeVisibility | null): number {
  switch (visibility) {
    case null:
      return 0;
    case 'locked':
    case 'post_v1':
      return 1;
    case 'available':
    case 'running':
    case 'paused':
    case 'completed':
      return 3;
  }
}
