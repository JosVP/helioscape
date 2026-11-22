import { Injectable, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import type { GameSpeed } from '@app/core/models';
import { gameTickDurationMs } from '@app/core/config/game-loop.config';
import { GameStateService } from './game-state.service';
import type { RealTimeTask } from './game-loop-task.model';

const DOCUMENT_HIDDEN_PAUSE_REASON = 'document-hidden';

/** Owns all game timers, including speed-independent, pause-aware runtime tasks. */
@Injectable({ providedIn: 'root' })
export class GameLoopService {
  private readonly gameState = inject(GameStateService);
  private readonly destroyRef = inject(DestroyRef);

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private hasStarted = false;
  private readonly _runId = signal<number | null>(null);
  private nextRunId = 0;
  private readonly tasks = new Set<RealTimeTask>();
  private readonly _pauseReasons = new Set<string>();
  private remainingMs: number = 0;
  private nextTickAt: number = 0;
  private readonly onDocumentVisibilityChange = (): void => {
    if (document.hidden) this.pauseFor(DOCUMENT_HIDDEN_PAUSE_REASON);
    else this.resumeFor(DOCUMENT_HIDDEN_PAUSE_REASON);
  };

  /** Changes on each start; null when stopped. Pausing retains the current run. */
  readonly runId = this._runId.asReadonly();
  readonly tickMs = computed(() => gameTickDurationMs(this.gameState.gameSpeed()));
  readonly tickCssDuration = computed(() => `${this.tickMs()}ms`);

  constructor() {
    effect(() => {
      const ms = this.tickMs();
      untracked(() => {
        if (this.intervalId !== null) {
          this.cancelScheduled(/* saveRemaining */ false);
          this.schedule(ms);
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
    if (this._pauseReasons.size > 0) return;
    this.remainingMs = 0;
    this.schedule(this.tickMs());
  }

  /** Stop the clock. Stores remaining tick time so resume() can catch up cleanly. */
  stop(): void {
    this.hasStarted = false;
    this._runId.set(null);
    this.cancelScheduled(/* saveRemaining */ true);
    for (const task of this.tasks) this.cancelTask(task);
  }

  /** Stop the clock and mark the game as paused. */
  pause(): void {
    this.pauseFor('manual');
  }

  /** Unpause and restart the clock, honouring any saved remaining tick time. */
  resume(): void {
    this.resumeFor('manual');
  }

  /** Pause ownership is independent for each named reason. */
  pauseFor(reason: string): void {
    this.gameState.setPaused(true);
    if (this._pauseReasons.has(reason)) return;
    this._pauseReasons.add(reason);
    if (this._pauseReasons.size === 1) {
      this.cancelScheduled(/* saveRemaining */ true);
    }
    this.reconcileTasks(true);
  }

  /** Reconcile hydrated pause state even when this reason was absent. */
  resumeFor(reason: string): void {
    this._pauseReasons.delete(reason);
    this.gameState.setPaused(this._pauseReasons.size > 0);
    if (this._pauseReasons.size === 0 && this.hasStarted && this.intervalId === null) {
      this.schedule(this.tickMs());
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

  /** Honour partial ticks when resuming before returning to regular cadence. */
  private schedule(ms: number): void {
    const firstDelay = this.remainingMs > 0 ? this.remainingMs : ms;
    this.remainingMs = 0;
    this.nextTickAt = Date.now() + Math.min(firstDelay, ms);

    if (firstDelay < ms) {
      this.intervalId = setTimeout(() => {
        this.tick();
        this.nextTickAt = Date.now() + ms;
        this.intervalId = setInterval(() => {
          this.nextTickAt = Date.now() + ms;
          this.tick();
        }, ms);
      }, firstDelay) as unknown as ReturnType<typeof setInterval>;
    } else {
      this.intervalId = setInterval(() => {
        this.nextTickAt = Date.now() + ms;
        this.tick();
      }, ms);
    }
  }

  private cancelScheduled(saveRemaining: boolean): void {
    if (this.intervalId === null) return;
    clearTimeout(this.intervalId as unknown as ReturnType<typeof setTimeout>);
    clearInterval(this.intervalId);
    this.remainingMs = saveRemaining
      ? Math.max(0, this.nextTickAt - Date.now())
      : 0;
    this.intervalId = null;
  }

  /** Advance the game year — only when the game is not paused. */
  private tick(): void {
    if (!this.gameState.isPaused()) {
      this.gameState.advanceYear();
    }
  }
}
