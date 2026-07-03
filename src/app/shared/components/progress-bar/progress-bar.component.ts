import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

/** Clamps a 0–1 fraction and converts to integer percent 0–100. */
export function computeValuePct(value: number): number {
  return Math.round(Math.min(1, Math.max(0, value)) * 100);
}

/**
 * Returns a CSS colour token for the stability variant.
 *   0–0.33  → --color-bad
 *   0.33–0.66 → --color-warn
 *   0.66–1   → --color-good
 */
export function computeStabilityColor(value: number): string {
  const v = Math.min(1, Math.max(0, value));
  if (v < 0.33) return 'var(--color-bad)';
  if (v < 0.66) return 'var(--color-warn)';
  return 'var(--color-good)';
}

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    '[attr.aria-valuemin]': '0',
    '[attr.aria-valuemax]': '100',
    '[attr.aria-valuenow]': 'valuePct()',
    '[class.is-animated]': 'animated()',
    '[class]': '"variant-" + variant()',
  },
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
})
export class ProgressBarComponent {
  /** 0–1 fraction. Clamped internally. */
  readonly value = input.required<number>();

  /** Colour variant. 'stability' shifts bad->warn->good based on value. */
  readonly variant = input<'default' | 'stability'>('default');

  /** When true, applies --transition-tick (1 s linear) to the fill width. */
  readonly animated = input<boolean>(false);

  readonly valuePct = computed(() => computeValuePct(this.value()));
  readonly stabilityColor = computed(() => computeStabilityColor(this.value()));
}
