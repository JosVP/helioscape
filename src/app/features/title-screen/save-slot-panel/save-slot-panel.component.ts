import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import type { SlotInfo } from '@app/core/services/save.service';
import { SaveService } from '@app/core/services/save.service';

export type SaveSlotMode = 'NEW_GAME' | 'LOAD' | 'SAVE' | 'DELETE';

interface SlotPair {
  slot: number;
  info: SlotInfo;
}

interface PendingConfirm {
  slot: number;
  type: 'overwrite' | 'delete';
}

@Component({
  selector: 'app-save-slot-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './save-slot-panel.component.html',
  styleUrl: './save-slot-panel.component.scss',
})
export class SaveSlotPanelComponent {
  private readonly saveService = inject(SaveService);
  private readonly router = inject(Router);

  readonly mode = input.required<SaveSlotMode>();
  readonly slotSelected = output<number>();
  readonly closed = output<void>();
  readonly saved = output<void>();

  private readonly _allSlots = signal<SlotPair[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  private readonly _pendingConfirm = signal<PendingConfirm | null>(null);
  readonly pendingConfirm = this._pendingConfirm.asReadonly();

  /** Autosave slot (0) is only visible in LOAD mode. */
  readonly visibleSlots = computed(() =>
    this._allSlots().filter((pair) => this.mode() === 'LOAD' || pair.slot !== 0),
  );

  constructor() {
    void this._refreshSlots().catch(() => {
      this.error.set('We cannot read our saves. Close this panel and try again.');
    }).finally(() => this.loading.set(false));
  }

  onAction(slot: number, info: SlotInfo): void {
    if (this.busy() || this.loading()) return;
    this.error.set(null);
    if (info.error === 'unavailable') {
      this.error.set('We cannot access this slot. Close this panel and try again.');
      return;
    }
    this._pendingConfirm.set(null);
    switch (this.mode()) {
      case 'NEW_GAME':
        if (info.exists) {
          this._pendingConfirm.set({ slot, type: 'overwrite' });
        } else {
          this.startNewGame(slot);
        }
        break;
      case 'LOAD':
        if (info.exists && !info.error) void this.completeAction(slot, 'LOAD');
        break;
      case 'SAVE':
        if (info.exists) this._pendingConfirm.set({ slot, type: 'overwrite' });
        else void this.completeAction(slot, 'SAVE');
        break;
      case 'DELETE':
        if (info.exists) this.onDeleteRequest(slot);
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // Overwrite confirm
  // ---------------------------------------------------------------------------

  onConfirmOverwrite(slot: number): void {
    if (this.busy()) return;
    this._pendingConfirm.set(null);
    if (this.mode() === 'SAVE') void this.completeAction(slot, 'SAVE');
    else this.startNewGame(slot);
  }

  // ---------------------------------------------------------------------------
  // Delete confirm
  // ---------------------------------------------------------------------------

  onDeleteRequest(slot: number): void {
    if (this.busy()) return;
    this._pendingConfirm.set({ slot, type: 'delete' });
  }

  onConfirmDelete(slot: number): void {
    if (this.busy()) return;
    this._pendingConfirm.set(null);
    void this.completeAction(slot, 'DELETE');
  }

  // ---------------------------------------------------------------------------
  // Shared cancel
  // ---------------------------------------------------------------------------

  onCancelConfirm(): void {
    this._pendingConfirm.set(null);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  actionLabel(slot: number, info: SlotInfo): string {
    if (this.mode() === 'LOAD') return 'Load';
    if (this.mode() === 'SAVE') return info.exists ? 'Overwrite' : 'Save Here';
    if (this.mode() === 'DELETE') return 'Delete';
    // NEW_GAME
    return info.exists ? 'Overwrite' : 'Start Here';
  }

  formatTimestamp(ts: number | undefined): string {
    if (!ts || !Number.isFinite(ts) || Math.abs(ts) > 8.64e15) return '—';
    return new Intl.DateTimeFormat('default', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  }

  panelTitle(): string {
    switch (this.mode()) {
      case 'NEW_GAME': return 'Choose Save Slot';
      case 'LOAD':     return 'Load Game';
      case 'SAVE':     return 'Save Game';
      case 'DELETE':   return 'Delete Save';
    }
  }

  private async _refreshSlots(): Promise<void> {
    const infos = await this.saveService.getAllSlotInfos();
    this._allSlots.set(infos.map((info, slot) => ({ slot, info })));
  }

  requestClose(): void {
    if (!this.busy()) this.closed.emit();
  }

  private startNewGame(slot: number): void {
    this.slotSelected.emit(slot);
    this.busy.set(true);
    void Promise.resolve(this.router.navigate(['/game'], { queryParams: { slot } }))
      .then((navigated) => { if (navigated === false) throw new Error('Navigation cancelled'); })
      .catch(() => this.error.set('We cannot enter this timeline. Please try again.'))
      .finally(() => this.busy.set(false));
  }

  private async completeAction(slot: number, action: 'SAVE' | 'LOAD' | 'DELETE'): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const succeeded = await (action === 'SAVE' ? this.saveService.save(slot) :
        action === 'LOAD' ? this.saveService.load(slot) : this.saveService.delete(slot));
      if (!succeeded) {
        this.error.set(this.saveService.error?.() ?? `We cannot ${action.toLowerCase()} this save. Please try again.`);
        return;
      }
      if (action === 'DELETE') { await this._refreshSlots(); return; }
      if (action === 'LOAD' && this.router.url?.split(/[?#]/)[0] !== '/game'
        && await this.router.navigate(['/game']) === false) {
        this.error.set('We load this timeline, but cannot open it. Please try again.');
        return;
      }
      this.slotSelected.emit(slot);
      if (action === 'SAVE') this.saved.emit();
      this.closed.emit();
    } catch {
      this.error.set(`We cannot ${action.toLowerCase()} this save. Please try again.`);
    } finally { this.busy.set(false); }
  }
}
