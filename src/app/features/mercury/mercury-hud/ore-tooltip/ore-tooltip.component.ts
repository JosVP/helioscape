import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { MercuryMiningLocation } from '@app/core/services/data.service';

@Component({
  selector: 'app-mercury-ore-tooltip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ore-tooltip.component.html',
  styleUrl: './ore-tooltip.component.scss',
})
export class MercuryOreTooltipComponent {
  readonly miningLocation = input<MercuryMiningLocation | null>(null);
  readonly mousePosition = input<{ x: number; y: number } | null>(null);

  readonly visible = computed(() => this.miningLocation() !== null && this.mousePosition() !== null);

  readonly styleVars = computed(() => {
    const position = this.mousePosition();
    if (!position) {
      return {};
    }
    return {
      '--tooltip-x': `${position.x + 16}px`,
      '--tooltip-y': `${position.y - 12}px`,
    };
  });
}
