import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal,
  untracked } from '@angular/core';
import type { ColonizationPlanetId } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettlementIdentityService } from '@app/core/systems/settlement-identity.service';

@Component({
  selector: 'app-settlement-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settlement-history.component.html',
  styleUrl: './settlement-history.component.scss',
})
export class SettlementHistoryComponent {
  private readonly gameState = inject(GameStateService);
  readonly identity = inject(SettlementIdentityService);

  readonly planetId = input.required<ColonizationPlanetId>();
  readonly settlementId = input<string | null>(null);
  readonly renameValue = signal('');
  readonly status = signal('');
  readonly settlement = computed(() => {
    const id = this.settlementId();
    return id ? this.gameState.colonization()[this.planetId()].settlements[id] ?? null : null;
  });
  readonly tags = computed(() => {
    const settlement = this.settlement();
    return settlement ? this.identity.tags(this.planetId(), settlement.id) : [];
  });
  readonly subtitle = computed(() => {
    const settlement = this.settlement();
    return settlement ? this.identity.subtitle(this.planetId(), settlement.id) : null;
  });
  readonly timeline = computed(() => this.identity.timeline(this.planetId()));
  readonly nameValidation = computed(() => {
    const settlement = this.settlement();
    return settlement
      ? this.identity.validateName(this.planetId(), this.renameValue(), settlement.id) : null;
  });
  readonly suggestionListId = computed(() => `${this.planetId()}-rename-suggestions`);
  private readonly renameContextKey = computed(() => JSON.stringify([
    this.planetId(), this.settlementId(), this.settlement()?.name ?? '',
  ]));
  private synchronizedRenameKey: string | null = null;

  constructor() {
    effect(() => {
      const key = this.renameContextKey();
      untracked(() => {
        if (this.synchronizedRenameKey !== key) this.resetRenameDraft(key);
      });
    });
  }

  onNameInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.renameValue.set(event.target.value);
  }

  rename(): void {
    const settlement = this.settlement();
    const renamed = settlement
      ? this.identity.rename(this.planetId(), settlement.id, this.renameValue()) : false;
    // Sync before the scheduled effect so our own persisted rename retains success feedback.
    if (renamed) this.resetRenameDraft(this.renameContextKey());
    this.status.set(renamed ? 'Settlement name updated.'
      : this.nameValidation()?.reason ?? 'Settlement name could not be changed.');
  }

  private resetRenameDraft(key: string): void {
    this.synchronizedRenameKey = key;
    this.renameValue.set(this.settlement()?.name ?? '');
    this.status.set('');
  }
}
