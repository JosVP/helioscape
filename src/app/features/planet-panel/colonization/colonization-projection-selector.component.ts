import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ColonizationProjectionPhaseOption } from '@app/core/models';

@Component({
  selector: 'app-colonization-projection-selector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-projection-selector.component.html',
  styleUrl: './colonization-projection-selector.component.scss',
})
export class ColonizationProjectionSelectorComponent {
  readonly options = input.required<readonly ColonizationProjectionPhaseOption[]>();
  readonly selectedPhaseId = input.required<string | null>();
  readonly phaseSelected = output<string | null>();

  select(option: ColonizationProjectionPhaseOption): void {
    this.phaseSelected.emit(option.selectionId);
  }
}
