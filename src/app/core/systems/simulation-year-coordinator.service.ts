import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { GameStateService } from '@app/core/services/game-state.service';
import type {
  SimulationMonthProcessor,
  SimulationTimelineReconciler,
  SimulationYearProcessor,
} from './simulation-year-processor';

/** Runs month boundaries and their annual work synchronously in a stable order. */
@Injectable({ providedIn: 'root' })
export class SimulationYearCoordinatorService {
  private readonly gameState = inject(GameStateService);
  private readonly yearProcessors: SimulationYearProcessor[] = [];
  private readonly monthProcessors: SimulationMonthProcessor[] = [];
  private readonly timelineReconcilers: SimulationTimelineReconciler[] = [];
  private readonly activated = signal(false);
  private processing = false;
  private reconciliationComplete = false;
  private lastRevision: number;
  private lastProcessedYear: number;

  constructor() {
    this.lastRevision = untracked(() => this.gameState.timelineRevision());
    this.lastProcessedYear = untracked(() => this.gameState.timelineOriginYear());
    effect(() => {
      if (!this.activated()) return;
      this.gameState.timelineRevision();
      this.gameState.gameYear();
      untracked(() => this.synchronize());
    });
  }

  get isProcessing(): boolean {
    return this.processing;
  }

  activate(): void {
    this.activated.set(true);
  }

  synchronize(shouldStop: () => boolean = () => false): void {
    if (!this.activated() || this.processing || shouldStop()) return;
    const revision = this.gameState.timelineRevision();
    const year = this.gameState.gameYear();
    if (revision !== this.lastRevision) {
      this.rebase(revision);
      this.reconcileTimeline(this.gameState.timelineOriginYear(),
        this.gameState.simulationMonthOfYear(), revision);
    } else if (!this.reconciliationComplete) {
      this.reconcileTimeline(this.gameState.timelineOriginYear(),
        this.gameState.simulationMonthOfYear(), revision);
    }
    if (this.reconciliationComplete) this.processYearsThrough(year, revision, shouldStop);
  }

  registerYearProcessor(processor: SimulationYearProcessor): void {
    this.register(this.yearProcessors, processor);
  }

  registerMonthProcessor(processor: SimulationMonthProcessor): void {
    this.register(this.monthProcessors, processor);
  }

  registerTimelineReconciler(processor: SimulationTimelineReconciler): void {
    this.register(this.timelineReconcilers, processor);
  }

  processNextMonth(shouldStop: () => boolean = () => false): boolean {
    if (this.processing || shouldStop() || this.gameState.pendingSimulationMonths() === 0) return false;
    this.synchronize(shouldStop);
    if (shouldStop()) return false;
    this.processing = true;
    const revision = this.gameState.timelineRevision();
    const previousYear = this.gameState.gameYear();
    const previousMonth = this.gameState.simulationMonthOfYear();
    try {
      this.gameState.advanceSimulationMonth();
      if (this.timelineChanged(revision)) return true;
      this.processMonthProcessors(previousYear, previousMonth + 1, revision);
      if (!this.timelineChanged(revision) && previousMonth === 11) {
        this.processYearsThrough(this.gameState.gameYear(), revision, shouldStop);
      }
      return true;
    } finally {
      this.processing = false;
    }
  }

  drainPendingMonths(shouldStop: () => boolean = () => false): void {
    while (!shouldStop() && this.gameState.pendingSimulationMonths() > 0) {
      if (!this.processNextMonth(shouldStop)) return;
    }
  }

  private processMonthProcessors(year: number, month: number, revision: number): void {
    for (const processor of this.monthProcessors) {
      if (this.timelineChanged(revision)) return;
      processor.processMonth(year, month);
    }
  }

  private processYearsThrough(year: number, revision: number, shouldStop: () => boolean): void {
    if (this.processing && year <= this.lastProcessedYear) return;
    const wasProcessing = this.processing;
    this.processing = true;
    try {
      while (this.lastProcessedYear < year) {
        const nextYear = this.lastProcessedYear + 1;
        for (const processor of this.yearProcessors) {
          if (this.timelineChanged(revision)) return;
          processor.processYear(nextYear);
        }
        if (this.timelineChanged(revision)) return;
        this.lastProcessedYear = nextYear;
        if (shouldStop()) return;
      }
    } finally {
      this.processing = wasProcessing;
    }
  }

  private timelineChanged(revision: number): boolean {
    const currentRevision = this.gameState.timelineRevision();
    if (currentRevision === revision) return false;
    this.rebase(currentRevision);
    this.reconcileTimeline(this.gameState.timelineOriginYear(),
      this.gameState.simulationMonthOfYear(), currentRevision);
    return true;
  }

  private reconcileTimeline(year: number, month: number, revision: number): void {
    const wasProcessing = this.processing;
    this.processing = true;
    try {
      for (const reconciler of this.timelineReconcilers) {
        if (this.gameState.timelineRevision() !== revision) return;
        reconciler.reconcileDate(year, month);
      }
    } finally {
      this.processing = wasProcessing;
    }
    this.reconciliationComplete = this.gameState.timelineRevision() === revision;
  }

  private rebase(revision: number): void {
    this.lastRevision = revision;
    this.lastProcessedYear = this.gameState.timelineOriginYear();
  }

  private register<T extends { readonly id: string; readonly order: number }>(
    processors: T[],
    processor: T,
  ): void {
    if (processors.some((item) => item.id === processor.id)) {
      throw new Error(`Simulation processor "${processor.id}" is already registered`);
    }
    processors.push(processor);
    processors.sort((left, right) => left.order - right.order || left.id.localeCompare(right.id));
  }
}
