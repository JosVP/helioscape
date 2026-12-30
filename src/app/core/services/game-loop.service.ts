import { Injectable, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import type { GameSpeed } from '@app/core/models';
import { SimulationYearCoordinatorService } from '@app/core/systems/simulation-year-coordinator.service';
import { gameTickDurationMs } from '@app/core/config/game-loop.config';
import { GameStateService } from './game-state.service';
import { accrueSimulationClock } from './game-loop-clock';
import type { RealTimeTask } from './game-loop-task.model';

const DOCUMENT_HIDDEN_PAUSE_REASON = 'document-hidden';

/** Owns all game timers, including speed-independent, pause-aware runtime tasks. */
@Injectable({ providedIn: 'root' })
export class GameLoopService {
  private readonly gameState = inject(GameStateService);
  private readonly coordinator = inject(SimulationYearCoordinatorService);
  private readonly destroyRef = inject(DestroyRef);

  private intervalId: ReturnType<typeof setTimeout> | null = null;
  private hasStarted = false;
  private readonly _runId = signal<number | null>(null);
  private nextRunId = 0;
  private readonly tasks = new Set<RealTimeTask>();
  private readonly _pauseReasons = new Set<string>();
  private lastClockUpdateAt: number | null = null;
  private monthDurationMs = 0;
  private readonly onDocumentVisibilityChange = (): void => {
    if (document.hidden) this.pauseFor(DOCUMENT_HIDDEN_PAUSE_REASON);
    else if (this._pauseReasons.has(DOCUMENT_HIDDEN_PAUSE_REASON)) {
      this.resumeFor(DOCUMENT_HIDDEN_PAUSE_REASON);
    }
  };

  /** Changes on each start; null when stopped. Pausing retains the current run. */
  readonly runId = this._runId.asReadonly();
  readonly tickMs = computed(() => gameTickDurationMs(this.gameState.gameSpeed()));
  readonly tickCssDuration = computed(() => `${this.tickMs()}ms`);

  constructor() {
    effect(() => {
      const ms = this.tickMs();
      untracked(() => {
        const wasScheduled = this.intervalId !== null;
        if (wasScheduled) {
          this.captureClock();
          this.cancelScheduled();
        }
        this.monthDurationMs = ms / 12;
        if (wasScheduled) {
          this.lastClockUpdateAt = Date.now();
          this.scheduleNextMonth();
        }
      });
    });
    effect(() => {
      const paused = this.gameState.isPaused();
      untracked(() => this.reconcileTasks(paused));
    });
    document.addEventListener('visibilitychange', this.onDocumentVisibilityChange);
    this.onDocumentVisibilityChange();
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('visibilitychange', this.onDocumentVisibilityChange);
      this.stop();
    });
  }

  /** Start the game clock from scratch (no-op if already running). */
  start(): void {
    if (this.hasStarted) return;
    this.hasStarted = true;
    this._runId.set(++this.nextRunId);
    this.reconcileTasks(this.gameState.isPaused());
    this.monthDurationMs = this.tickMs() / 12;
    if (this._pauseReasons.size > 0 || this.gameState.isPaused()) return;
    this.lastClockUpdateAt = Date.now();
    this.scheduleNextMonth();
  }

  /** Stop the clock while retaining partial-month progress and pending catch-up. */
  stop(): void {
    if (this.intervalId !== null) this.captureClock();
    this.hasStarted = false;
    this._runId.set(null);
    this.cancelScheduled();
    this.lastClockUpdateAt = null;
    for (const task of this.tasks) this.cancelTask(task);
  }

  pause(): void { this.pauseFor('manual'); }

  /** Unpause and restart the clock from its saved month position. */
  resume(): void { this.resumeFor('manual'); }

  /** Pause ownership is independent for each named reason. */
  pauseFor(reason: string): void {
    if (this._pauseReasons.has(reason)) return;
    if (this._pauseReasons.size === 0) this.captureClock();
    this.gameState.setPaused(true);
    this._pauseReasons.add(reason);
    if (this._pauseReasons.size === 1) {
      this.cancelScheduled();
    }
    this.reconcileTasks(true);
  }

  isPauseReasonActive(reason: string): boolean {
    return this._pauseReasons.has(reason);
  }

  /** Reconcile hydrated pause state even when this reason was absent. */
  resumeFor(reason: string): void {
    this._pauseReasons.delete(reason);
    this.gameState.setPaused(this._pauseReasons.size > 0);
    if (this._pauseReasons.size === 0 && this.hasStarted && this.intervalId === null) {
      this.monthDurationMs = this.tickMs() / 12;
      this.lastClockUpdateAt = Date.now();
      this.scheduleNextMonth();
    }
    this.reconcileTasks(this.gameState.isPaused());
  }

  setSpeed(speed: GameSpeed): void {
    this.gameState.setSpeed(speed);
  }

  /** Delay counts only unpaused real milliseconds, never game years or speed. */
  scheduleRealTimeTask(delayMs: number, callback: () => void): () => void {
    const task: RealTimeTask = {
      remainingMs: Math.max(0, delayMs), startedAt: 0, timer: null, callback,
    };
    this.tasks.add(task);
    this.reconcileTasks(this.gameState.isPaused());
    return () => this.cancelTask(task);
  }

  private reconcileTasks(paused: boolean): void {
    const active = !paused && this._pauseReasons.size === 0 && this.hasStarted;
    for (const task of this.tasks) {
      if (!active && task.timer !== null) {
        clearTimeout(task.timer);
        task.timer = null;
        task.remainingMs = Math.max(0, task.remainingMs - (Date.now() - task.startedAt));
      } else if (active && task.timer === null) {
        task.startedAt = Date.now();
        task.timer = setTimeout(() => {
          task.timer = null;
          task.remainingMs = 0;
          if (this.gameState.isPaused() || this._pauseReasons.size > 0) return;
          this.captureClock();
          this.coordinator.drainPendingMonths(() => this.isPauseReasonActive('phase-choice'));
          if (this.isPauseReasonActive('phase-choice')) return;
          this.tasks.delete(task);
          task.callback();
        }, task.remainingMs);
      }
    }
  }

  private cancelTask(task: RealTimeTask): void {
    if (task.timer !== null) clearTimeout(task.timer);
    task.timer = null;
    this.tasks.delete(task);
  }

  flushClock(): void {
    if (this.intervalId === null) return;
    this.captureClock();
    this.cancelScheduled();
    if (!this.gameState.isPaused()) {
      this.lastClockUpdateAt = Date.now();
      this.scheduleNextMonth();
    }
  }

  private scheduleNextMonth(): void {
    if (!this.hasStarted || this.gameState.isPaused() || this._pauseReasons.size > 0) return;
    const delay = this.gameState.pendingSimulationMonths() > 0
      ? 0
      : (1 - this.gameState.simulationMonthProgress()) * this.monthDurationMs;
    this.intervalId = setTimeout(() => this.tick(), Math.max(0, Math.ceil(delay)));
  }

  private cancelScheduled(): void {
    if (this.intervalId === null) return;
    clearTimeout(this.intervalId);
    this.intervalId = null;
  }

  private captureClock(): void {
    if (this.lastClockUpdateAt === null || this.monthDurationMs <= 0) return;
    const elapsed = Math.max(0, Date.now() - this.lastClockUpdateAt);
    const position = accrueSimulationClock({
      monthProgress: this.gameState.simulationMonthProgress(),
      pendingMonths: this.gameState.pendingSimulationMonths(),
    }, elapsed, this.monthDurationMs);
    this.gameState.recordSimulationClock(position.monthProgress, position.pendingMonths);
    this.lastClockUpdateAt = Date.now();
  }

  private tick(): void {
    this.intervalId = null;
    if (this.gameState.isPaused() || this._pauseReasons.size > 0) return;
    this.captureClock();
    if (this.gameState.pendingSimulationMonths() > 0) {
      this.coordinator.processNextMonth(() => this.isPauseReasonActive('phase-choice'));
    }
    if (!this.gameState.isPaused()) this.scheduleNextMonth();
  }
}
