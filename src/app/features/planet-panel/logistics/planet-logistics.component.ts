import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LogisticsService } from '@app/core/systems/logistics.service';

@Component({
  selector: 'app-planet-logistics',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planet-logistics.component.html',
  styleUrl: './planet-logistics.component.scss',
})
export class PlanetLogisticsComponent {
  private readonly logistics = inject(LogisticsService);

  readonly planetId = input.required<string>();
  readonly planetName = input.required<string>();
  readonly status = computed(() => this.logistics.getPlanetStatus(this.planetId()));
}
