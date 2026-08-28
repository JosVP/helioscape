import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { ConfirmDialogComponent } from '@app/shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-venus-opening-decision',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ConfirmDialogComponent],
  templateUrl: './venus-opening-decision.component.html',
  styleUrl: './venus-opening-decision.component.scss',
})
export class VenusOpeningDecisionComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly terraformingService = inject(TerraformingService);

  readonly planetId = input.required<string>();

  /** Whether the Europa impact confirm dialog is open. */
  readonly showEuropaConfirm = signal(false);
  readonly europaBlockers = computed(() => this.terraformingService.getEuropaImpactBlockers());
  readonly openingBlockers = computed(() => this.terraformingService.getVenusOpeningBlockers());
  readonly europaCost = computed(() => this.data.getTerraformingPlanet('venus').openingDecision?.choices
    .find((choice) => choice.id === 'venus_od_europa_impact')?.cost ?? {});
  readonly europaConfirmMessage = computed(() => {
    const cost = this.europaCost();
    const resources = [
      cost.commonOre ? `${cost.commonOre} common ore` : '',
      cost.rareMetals ? `${cost.rareMetals} rare metals` : '',
      cost.polarVolatiles ? `${cost.polarVolatiles} polar volatiles` : '',
    ].filter(Boolean).join(', ');
    return `Sending Europa into Venus will destroy it permanently. Mercury will queue the Europa Anchoring Network, Europa Redirection Array, and Europa Guidance Fleet in order. The 60-year redirection begins once all three are operational at Europa. Impact authorisation costs ${resources}. This cannot be undone.`;
  });

  commitWild(): void {
    this.terraformingService.commitVenusOpeningDecision('wild');
  }

  requestEuropaConfirm(): void {
    if (this.europaBlockers().length > 0) return;
    this.showEuropaConfirm.set(true);
  }

  confirmEuropa(): void {
    if (this.europaBlockers().length > 0) return;
    this.terraformingService.commitVenusOpeningDecision('europa_impact');
    this.showEuropaConfirm.set(false);
  }

  cancelEuropaConfirm(): void {
    this.showEuropaConfirm.set(false);
  }
}
