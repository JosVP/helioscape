import { Injectable, inject, signal } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import type { PreparedSettlerTarget } from '@app/core/models/colonization-settler.model';
import { SettlerTransportService } from '@app/core/systems/settler-transport.service';

type FoundingTarget = Extract<PreparedSettlerTarget, { kind: 'ordinary_founding' }>;

export interface FoundingConfirmation {
  readonly id: string;
  readonly target: FoundingTarget;
  readonly settlers: number;
  readonly cost: Readonly<ResourceStore>;
  readonly context: string;
}

@Injectable()
export class SettlerFoundingConfirmationService {
  private readonly transport = inject(SettlerTransportService);
  private readonly current = signal<FoundingConfirmation | null>(null);
  readonly pending = this.current.asReadonly();

  open(id: string, target: FoundingTarget, settlers: number,
    cost: Readonly<ResourceStore>, context: string): void {
    if (!this.current()) this.current.set({ id, target: { ...target }, settlers, cost: { ...cost }, context });
  }

  close(): void {
    this.current.set(null);
  }

  confirm(id: string, target: PreparedSettlerTarget | null, settlers: number,
    cost: Readonly<ResourceStore> | null, context: string): 'accepted' | 'stale' | 'rejected' {
    const pending = this.current();
    this.close();
    if (!pending || pending.id !== id || pending.context !== context || pending.settlers !== settlers
      || target?.kind !== 'ordinary_founding' || !sameTarget(pending.target, target)
      || !cost || !sameCost(pending.cost, cost)) return 'stale';
    return this.transport.commit(id, target, settlers, pending.cost) ? 'accepted' : 'rejected';
  }
}

function sameTarget(left: FoundingTarget, right: FoundingTarget): boolean {
  return left.planetId === right.planetId && left.projectId === right.projectId
    && left.settlementId === right.settlementId && left.settlementName === right.settlementName
    && left.regionId === right.regionId && left.environment === right.environment
    && left.primaryFocus === right.primaryFocus && left.investmentPresetId === right.investmentPresetId;
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}
