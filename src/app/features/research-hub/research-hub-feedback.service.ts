import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { NodeVisibility, ResearchNodeEntry } from './research-hub-view.model';

@Injectable()
export class ResearchHubFeedbackService {
  readonly recentlyCompletedIds = signal<ReadonlySet<string>>(new Set());
  readonly newlyAvailableIds = signal<ReadonlySet<string>>(new Set());

  private readonly transientFeedbackDurationMs = 2000;
  private readonly completionFeedbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly revealFeedbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private lastVisibleSnapshot = new Map<string, NodeVisibility>();
  private timelineRevision: number | undefined;

  markCompleted(nodeId: string): void {
    this.markTransient(this.recentlyCompletedIds, this.completionFeedbackTimers, [nodeId]);
  }

  observeAvailability(revision: number, entries: ReadonlyMap<string, ResearchNodeEntry>): void {
    const previous = this.lastVisibleSnapshot;
    this.lastVisibleSnapshot = new Map([...entries].map(([id, entry]) => [id, entry.visibility]));
    if (revision !== this.timelineRevision) {
      this.timelineRevision = revision;
      this.destroy();
      this.recentlyCompletedIds.set(new Set());
      this.newlyAvailableIds.set(new Set());
      return;
    }
    const revealedIds: string[] = [];
    for (const [nodeId, entry] of entries) {
      if (previous.get(nodeId) !== 'locked') continue;
      if (entry.visibility === 'available') revealedIds.push(nodeId);
      if (entry.node.automaticMilestone && entry.visibility === 'completed') this.markCompleted(nodeId);
    }
    this.markTransient(this.newlyAvailableIds, this.revealFeedbackTimers, revealedIds);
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
