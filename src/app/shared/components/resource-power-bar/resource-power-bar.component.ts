import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { ResearchSlotStripComponent } from '@app/shared/components/research-slot-strip/research-slot-strip.component';
import { buildPowerDisplay } from '@app/shared/utils/power-display.utils';

const POWER_SEGMENT_COUNT = 12;

@Component({
  selector: 'app-resource-power-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, ResearchSlotStripComponent],
  templateUrl: './resource-power-bar.component.html',
  styleUrl: './resource-power-bar.component.scss',
})
export class ResourcePowerBarComponent {
  private readonly gameState = inject(GameStateService);

  readonly showReservationInputs = input<boolean>(false);
  readonly resources = computed(() => this.gameState.mercuryResources());

  readonly resourceRates = this.gameState.mercuryResourceRates;

  readonly powerSegments = Array.from({ length: POWER_SEGMENT_COUNT }, (_, index) => index);
  readonly generatedPowerWatts = computed(() =>
    this.gameState.mercuryLocalPower().producedGw * 1e9 + this.gameState.dysonEnergyWatts()
  );
  readonly consumedPowerWatts = computed(() =>
    this.gameState.mercuryLocalPower().consumedGw * 1e9
  );
  readonly powerDisplay = computed(() =>
    buildPowerDisplay(this.consumedPowerWatts(), this.generatedPowerWatts())
  );
  readonly powerBarPercent = computed(() => {
    const generated = this.generatedPowerWatts();
    if (generated <= 0) return this.consumedPowerWatts() > 0 ? 100 : 0;
    return Math.min(100, (this.consumedPowerWatts() / generated) * 100);
  });
  readonly usedPowerSegments = computed(() =>
    Math.min(POWER_SEGMENT_COUNT, Math.floor(this.powerBarPercent() * POWER_SEGMENT_COUNT / 100))
  );
  readonly powerBarColor = computed<'green' | 'orange' | 'red'>(() => {
    const used = this.usedPowerSegments();
    if (used >= 10) return 'red';
    if (used >= 7) return 'orange';
    return 'green';
  });

  readonly reservations = computed(() => this.gameState.resourceReservations());
  readonly reservationKeys: ReadonlyArray<{ id: keyof ResourceStore; label: string }> = [
    { id: 'commonOre', label: 'Ore' },
    { id: 'rareMetals', label: 'Metals' },
    { id: 'polarVolatiles', label: 'Vol' },
  ];

  onReservationChange(resource: keyof ResourceStore, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.gameState.setResourceReservation(resource, value);
  }
}
