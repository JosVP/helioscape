import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DEFAULT_ORRERY_CAMERA_CONFIG } from '@app/features/orrery/orrery-scene.config';

@Component({
  selector: 'app-radial-planet-label',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--radial-label-left]': 'leftPercent',
    '[style.--radial-label-top]': 'topPercent',
  },
  templateUrl: './radial-planet-label.component.html',
  styleUrl: './radial-planet-label.component.scss',
})
export class RadialPlanetLabelComponent {
  private static nextInstanceId = 0;

  readonly designation = input.required<string>();
  readonly planetName = input.required<string>();
  readonly label = computed(() => `${this.designation()} | ${this.planetName()}`);
  readonly leftPercent = `${clampToPercent(DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.x)}%`;
  readonly topPercent = `${clampToPercent(DEFAULT_ORRERY_CAMERA_CONFIG.planetZoom.lookAt.y)}%`;
  readonly pathId = `planet-label-path-${RadialPlanetLabelComponent.nextInstanceId}`;
  readonly maskId = `planet-label-mask-${RadialPlanetLabelComponent.nextInstanceId++}`;
}

function clampToPercent(value: number): number {
  return Math.min(100, Math.max(0, value * 100));
}
