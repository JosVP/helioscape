import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { GameStateService } from '@app/core/services/game-state.service';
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
  private readonly terraformingService = inject(TerraformingService);

  readonly planetId = input.required<string>();

  /** Whether the Europa impact confirm dialog is open. */
  readonly showEuropaConfirm = signal(false);

  /** Europa window closes after game year 2133. */
  readonly canCommitEuropa = computed(() => this.gameState.gameYear() < 2133);

  commitWild(): void {
    this.terraformingService.commitVenusOpeningDecision('wild');
  }

  requestEuropaConfirm(): void {
    this.showEuropaConfirm.set(true);
  }

  confirmEuropa(): void {
    this.terraformingService.commitVenusOpeningDecision('europa_impact');
    this.showEuropaConfirm.set(false);
  }

  cancelEuropaConfirm(): void {
    this.showEuropaConfirm.set(false);
  }
}
