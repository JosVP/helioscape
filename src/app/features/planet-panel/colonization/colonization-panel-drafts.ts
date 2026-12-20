import type { WritableSignal } from '@angular/core';
import type { InvestmentPresetId } from '@app/core/models';
import type { SettlementFocus } from '@app/core/models/colonization-settlement.model';
import type { ColonizationActionQuote } from './colonization-panel-action.model';

export interface ColonizationDraftPorts {
  readonly allocation: WritableSignal<number>;
  readonly presetId: WritableSignal<InvestmentPresetId>;
  readonly settlementName: WritableSignal<string>;
  readonly siteId: WritableSignal<string | null>;
  readonly primaryFocus: WritableSignal<SettlementFocus | null>;
  readonly submittedQuote: WritableSignal<ColonizationActionQuote | null>;
  readonly actionStatus: WritableSignal<string>;
}
interface ColonizationDraftSnapshot {
  readonly allocation: number;
  readonly presetId: InvestmentPresetId;
  readonly settlementName: string;
  readonly siteId: string | null;
  readonly primaryFocus: SettlementFocus | null;
  readonly submittedQuote: ColonizationActionQuote | null;
  readonly actionStatus: string;
}
/** Host-lifetime drafts keyed by primitive target identity, never by replaced population objects. */
export class ColonizationPanelDrafts {
  private currentKey: string | null = null;
  private readonly snapshots = new Map<string, ColonizationDraftSnapshot>();

  enter(key: string, ports: ColonizationDraftPorts, initialize: () => void,
    clampAllocation: (value: number) => number): void {
    if (this.currentKey === key) return;
    if (this.currentKey) this.snapshots.set(this.currentKey, {
      allocation: ports.allocation(), presetId: ports.presetId(), settlementName: ports.settlementName(),
      siteId: ports.siteId(),
      primaryFocus: ports.primaryFocus(), submittedQuote: ports.submittedQuote(), actionStatus: ports.actionStatus(),
    });
    this.currentKey = key;
    const saved = this.snapshots.get(key);
    if (!saved) { initialize(); return; }
    ports.allocation.set(clampAllocation(saved.allocation));
    ports.presetId.set(saved.presetId);
    ports.settlementName.set(saved.settlementName);
    ports.siteId.set(saved.siteId);
    ports.primaryFocus.set(saved.primaryFocus);
    ports.submittedQuote.set(saved.submittedQuote);
    ports.actionStatus.set(saved.actionStatus);
  }
  clear(): void { this.currentKey = null; this.snapshots.clear(); }
}