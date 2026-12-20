import { signal } from '@angular/core';
import type { InvestmentPresetId } from '@app/core/models';
import type { SettlementFocus } from '@app/core/models/colonization-settlement.model';

interface TransportDraft {
  readonly id: string;
  readonly settlers: number;
  readonly name: string;
  readonly focus: SettlementFocus | null;
  readonly preset: InvestmentPresetId | null;
  readonly saved: boolean;
  readonly status: string;
}

/** Transient form state, keyed by primitive planet and selection identities. */
export class SettlerTransportDrafts {
  readonly id = signal('');
  readonly settlers = signal(0);
  readonly name = signal('');
  readonly focus = signal<SettlementFocus | null>(null);
  readonly preset = signal<InvestmentPresetId | null>(null);
  readonly saved = signal(false);
  readonly status = signal('');
  private readonly snapshots = new Map<string, TransportDraft>();
  private currentKey: string | null = null;
  private revision: number | null = null;

  enter(revision: number, key: string, minimum: number): boolean {
    if (this.revision !== revision) {
      this.snapshots.clear();
      this.currentKey = null;
      this.revision = revision;
    }
    if (this.currentKey === key) return false;
    this.suspend();
    this.currentKey = key;
    const snapshot = this.snapshots.get(key);
    if (snapshot) this.restore(snapshot);
    else this.reset(minimum);
    return true;
  }

  suspend(): void {
    if (this.currentKey !== null) this.snapshots.set(this.currentKey, {
      id: this.id(), settlers: this.settlers(), name: this.name(), focus: this.focus(),
      preset: this.preset(), saved: this.saved(), status: this.status(),
    });
    this.currentKey = null;
  }

  reset(minimum: number): void {
    this.restore({ id: crypto.randomUUID(), settlers: minimum, name: '', focus: null,
      preset: null, saved: false, status: '' });
  }

  private restore(draft: TransportDraft): void {
    this.id.set(draft.id);
    this.settlers.set(draft.settlers);
    this.name.set(draft.name);
    this.focus.set(draft.focus);
    this.preset.set(draft.preset);
    this.saved.set(draft.saved);
    this.status.set(draft.status);
  }
}
