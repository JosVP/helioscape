import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonCoverageComponent } from '@app/features/hud/dyson-coverage/dyson-coverage.component';
import { ResearchSlotStripComponent } from '@app/shared/components/research-slot-strip/research-slot-strip.component';

@Component({
  selector: 'app-resource-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, DysonCoverageComponent, ResearchSlotStripComponent],
  templateUrl: './resource-bar.component.html',
  styleUrl: './resource-bar.component.scss',
})
export class ResourceBarComponent {
  private readonly gameState = inject(GameStateService);
  readonly showReservationInputs = input<boolean>(false);
  readonly dysonCoverageOpen = input(false);
  readonly dysonCoverageOpenChanged = output<boolean>();
  readonly resources = computed(() => this.gameState.mercuryResources());
  readonly resourceRates = this.gameState.mercuryResourceRates;
  readonly reservations = computed(() => this.gameState.resourceReservations());
  readonly reservationKeys: ReadonlyArray<{ id: keyof ResourceStore; label: string }> = [
    { id: 'commonOre', label: 'Ore' },
    { id: 'rareMetals', label: 'Metals' },
    { id: 'polarVolatiles', label: 'Vol' },
  ];

  onReservationChange(resource: keyof ResourceStore, event: Event): void {
    this.gameState.setResourceReservation(resource, Number((event.target as HTMLInputElement).value));
  }
}
