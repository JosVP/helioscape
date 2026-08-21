import { Injectable, DestroyRef, computed, effect, inject, untracked } from '@angular/core';
import type { GameSpeed } from '@app/core/models';
import { gameTickDurationMs } from '@app/core/config/game-loop.config';
import { GameStateService } from './game-state.service';

const DOCUMENT_HIDDEN_PAUSE_REASON = 'document-hidden';

/**
 * GameLoopService — the single game clock.
 *
 * Drives gameYear forward via GameStateService.advanceYear() on each tick.
 * Uses setInterval (not RAF). All visual animation runs in component RAF loops independently.
 *
 * Base cadence comes from game-loop.config.ts; speed divides that duration.
 * Pause/resume preserves the remaining time in the current tick cycle for a clean feel.
 */
@Injectable({ providedIn: 'root' })
export class GameLoopService {
  private readonly gameState = inject(GameStateService);
  private readonly destroyRef = inject(DestroyRef);

  /** Raw handle for the active setInterval (or leading setTimeout on resume). */
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private hasStarted = false;

  /**
   * Set of active named pause reasons. The clock stops whenever this is non-empty.
   * Callers use pauseFor/resumeFor to register and release reasons independently.
   */
  private readonly _pauseReasons = new Set<string>();

  /**
   * Milliseconds remaining in the current tick cycle at the moment stop()/pause() was called.
   * Used by resume() so a paused mid-cycle tick fires at the right time instead of resetting.
   */
  private remainingMs: number = 0;

  /** Wall-clock timestamp of when the latest tick cycle started (for remainingMs calculation). */
  private cycleStart: number = 0;
  private readonly onDocumentVisibilityChange = (): void => {
    if (document.hidden) this.pauseFor(DOCUMENT_HIDDEN_PAUSE_REASON);
    else this.resumeFor(DOCUMENT_HIDDEN_PAUSE_REASON);
  };

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /** Derived tick interval driven by the GameStateService gameSpeed signal. */
  readonly tickMs = computed(() => gameTickDurationMs(this.gameState.gameSpeed()));
  readonly tickCssDuration = computed(() => `${this.tickMs()}ms`);

  constructor() {
    // When gameSpeed changes, restart the interval immediately with the new tickMs.
    // untracked() prevents this effect from tracking any signals inside the restart logic.
    effect(() => {
      const ms = this.tickMs(); // reactive dependency
      untracked(() => {
        if (this.intervalId !== null) {
          this.cancelScheduled(/* saveRemaining */ false);
          this.schedule(ms);
        }
      });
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
    if (this._pauseReasons.size > 0) return;
    this.remainingMs = 0;
    this.schedule(this.tickMs());
  }

  /** Stop the clock. Stores remaining tick time so resume() can catch up cleanly. */
  stop(): void {
    this.hasStarted = false;
    this.cancelScheduled(/* saveRemaining */ true);
  }

  /** Stop the clock and mark the game as paused. */
  pause(): void {
    this.pauseFor('manual');
  }

  /** Unpause and restart the clock, honouring any saved remaining tick time. */
  resume(): void {
    this.resumeFor('manual');
  }

  /**
   * Pause the clock for a named reason. Idempotent per reason.
   * The clock only stops on the first reason added.
   */
  pauseFor(reason: string): void {
    if (this._pauseReasons.has(reason)) return;
    this._pauseReasons.add(reason);
    if (this._pauseReasons.size === 1) {
      this.cancelScheduled(/* saveRemaining */ true);
      this.gameState.setPaused(true);
    }
  }

  /**
   * Release a named pause reason. The clock restarts only when all reasons are cleared.
   * No-op if the reason was never registered.
   */
  resumeFor(reason: string): void {
    if (!this._pauseReasons.has(reason)) return;
    this._pauseReasons.delete(reason);
    if (this._pauseReasons.size === 0 && this.hasStarted && this.intervalId === null) {
      this.gameState.setPaused(false);
      this.schedule(this.tickMs());
    }
  }

  /**
   * Switch game speed.
   * The effect() watching tickMs will restart the interval if the clock is running.
   */
  setSpeed(speed: GameSpeed): void {
    this.gameState.setSpeed(speed);
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /**
   * Start the recurring interval, optionally firing a short leading timeout first
   * to honour any remainingMs left over from a previous pause.
   */
  private schedule(ms: number): void {
    const firstDelay = this.remainingMs > 0 ? this.remainingMs : ms;
    this.remainingMs = 0;
    this.cycleStart = Date.now();

    if (firstDelay < ms) {
      // A partial tick is owed — fire it after firstDelay, then switch to the full cadence.
      this.intervalId = setTimeout(() => {
        this.tick();
        this.cycleStart = Date.now();
        this.intervalId = setInterval(() => {
          this.cycleStart = Date.now();
          this.tick();
        }, ms);
      }, firstDelay) as unknown as ReturnType<typeof setInterval>;
    } else {
      this.intervalId = setInterval(() => {
        this.cycleStart = Date.now();
        this.tick();
      }, ms);
    }
  }

  /**
   * Cancel the active interval/timeout.
   * @param saveRemaining When true, records how many ms were left in the current cycle
   *   so resume() can fire the next tick at the correct time.
   */
  private cancelScheduled(saveRemaining: boolean): void {
    if (this.intervalId === null) return;
    // In the browser both clearTimeout and clearInterval accept the same numeric handle.
    clearTimeout(this.intervalId as unknown as ReturnType<typeof setTimeout>);
    clearInterval(this.intervalId);
    this.remainingMs = saveRemaining
      ? Math.max(0, this.tickMs() - (Date.now() - this.cycleStart))
      : 0;
    this.intervalId = null;
  }

  /** Advance the game year — only when the game is not paused. */
  private tick(): void {
    if (!this.gameState.isPaused()) {
      this.gameState.advanceYear();
      // System services react to gameYear changes via their own effect() calls.
      // GameLoopService does NOT process year events directly.
    }
  }
}
