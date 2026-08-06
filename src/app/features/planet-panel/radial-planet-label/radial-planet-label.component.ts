import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-radial-planet-label',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './radial-planet-label.component.html',
  styleUrl: './radial-planet-label.component.scss',
})
export class RadialPlanetLabelComponent {
  private static nextInstanceId = 0;

  readonly designation = input.required<string>();
  readonly planetName = input.required<string>();
  readonly label = computed(() => `${this.designation()} | ${this.planetName()}`);
  readonly pathId = `planet-label-path-${RadialPlanetLabelComponent.nextInstanceId}`;
  readonly maskId = `planet-label-mask-${RadialPlanetLabelComponent.nextInstanceId++}`;
}
