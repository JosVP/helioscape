import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { SliderParam } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';

@Component({
  selector: 'app-terraforming-slider',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './terraforming-slider.component.html',
  styleUrl: './terraforming-slider.component.scss',
})
export class TerraformingSliderComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);

  readonly slider = input.required<SliderParam>();
  readonly planetId = input.required<string>();

  readonly currentValue = computed(
    () =>
      this.gameState.terraforming()[this.planetId()]?.sliderValues[this.slider().id] ??
      this.slider().defaultValue,
  );

  /** Reference to the native range input for imperative value sync after load. */
  private readonly rangeInput = viewChild<ElementRef<HTMLInputElement>>('rangeInput');

  constructor() {
    // Keep the native range input position in sync when state changes (e.g. load-from-save).
    effect(() => {
      const value = this.currentValue();
      const el = this.rangeInput()?.nativeElement;
      if (el) {
        el.value = String(value);
      }
    });
  }

  onInput(event: Event): void {
    const value = parseFloat((event.target as HTMLInputElement).value);
    this.terraformingService.setSliderValue(this.planetId(), this.slider().id, value);
  }
}
