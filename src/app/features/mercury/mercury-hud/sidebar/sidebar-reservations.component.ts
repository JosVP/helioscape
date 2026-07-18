import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GameStateService } from '@app/core/services/game-state.service';

@Component({
  selector: 'app-mercury-sidebar-reservations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar-reservations.component.html',
  styleUrl: './sidebar.component.scss',
})
export class MercurySidebarReservationsComponent {
  private readonly gameState = inject(GameStateService);

  readonly mercuryResources = computed(() => this.gameState.mercuryResources());
  readonly resourceReservations = computed(() => this.gameState.resourceReservations());

  setReservation(resource: 'commonOre' | 'rareMetals' | 'polarVolatiles', event: Event): void {
    const target = event.target as HTMLInputElement | null;
    if (!target) return;
    const parsed = Number.parseInt(target.value, 10);
    this.gameState.setResourceReservation(resource, Number.isFinite(parsed) ? parsed : 0);
  }
}
