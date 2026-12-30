import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SaveService } from '@app/core/services/save.service';
import { SettingsService } from '@app/core/services/settings.service';
import { GameStartupService } from './game-startup.service';

/** Shell-scoped lifetime: startup, visible persistence failures, and year-driven autosave. */
@Injectable()
export class GameSessionService {
  private readonly loop = inject(GameLoopService);
  private readonly state = inject(GameStateService);
  private readonly saves = inject(SaveService);
  private readonly settings = inject(SettingsService);
  private readonly startup = inject(GameStartupService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isReady = signal(false);
  private readonly isBusy = signal(false);
  private readonly operationError = signal<string | null>(null);
  readonly ready = this.isReady.asReadonly();
  readonly busy = this.isBusy.asReadonly();
  readonly error = this.operationError.asReadonly();
  private slotParam: string | null = null;
  private baseline: number | null = null;
  private revision = -1;

  constructor() {
    effect(() => {
      const shouldRun = this.ready() && this.state.mercuryMissionLaunched();
      this.state.timelineRevision();
      untracked(() => {
        if (shouldRun) this.loop.start();
        else if (this.loop.runId() !== null) this.loop.stop();
      });
    });
    effect(() => {
      const year = this.state.gameYear();
      const interval = this.settings.autosaveIntervalYears();
      const revision = this.saves.timelineRevision();
      const ready = this.ready();
      untracked(() => {
        if (!ready) return;
        if (this.revision !== revision) this.operationError.set(null);
        if (this.revision !== revision || this.baseline === null || year < this.baseline || interval <= 0) {
          this.revision = revision;
          this.baseline = year;
          return;
        }
        if (!this.busy() && year - this.baseline >= interval) {
          this.baseline = year;
          void this.persist(true);
        }
      });
    });
    this.destroyRef.onDestroy(() => this.loop.stop());
  }

  async enter(slotParam: string | null): Promise<void> {
    if (this.busy() || this.destroyRef.destroyed) return;
    this.slotParam = slotParam;
    this.isBusy.set(true);
    this.operationError.set(null);
    try {
      const saved = await this.startup.enterGame(slotParam);
      if (this.destroyRef.destroyed) return;
      this.operationError.set(saved ? null : 'We begin without a saved timeline. Retry saving before we leave.');
      this.baseline = this.state.gameYear();
      this.revision = this.saves.timelineRevision();
      this.isReady.set(true);
    } catch {
      if (!this.destroyRef.destroyed) {
        this.loop.stop();
        this.operationError.set('We cannot begin this timeline. We can retry or return to the title.');
      }
    } finally {
      if (!this.destroyRef.destroyed) this.isBusy.set(false);
    }
  }

  async retry(): Promise<void> {
    if (this.busy() || this.destroyRef.destroyed) return;
    if (!this.ready()) await this.enter(this.slotParam);
    else await this.persist(false);
  }

  private async persist(autosave: boolean): Promise<void> {
    this.isBusy.set(true);
    const revision = this.saves.timelineRevision();
    try {
      const saved = await (autosave ? this.saves.autosave() : this.saves.save(this.state.currentSaveSlot()));
      if (this.destroyRef.destroyed || revision !== this.saves.timelineRevision()) return;
      this.operationError.set(saved ? null : 'We cannot save this timeline. We can retry before we leave.');
    } catch {
      if (!this.destroyRef.destroyed && revision === this.saves.timelineRevision()) {
        this.operationError.set('We cannot save this timeline. We can retry before we leave.');
      }
    } finally {
      if (!this.destroyRef.destroyed) this.isBusy.set(false);
    }
  }
}