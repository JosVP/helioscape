import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-colonization-rating-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './colonization-rating-bar.component.html',
  styleUrl: './colonization-rating-bar.component.scss',
})
export class ColonizationRatingBarComponent {
  readonly value = input.required<number>();
  readonly segments = [1, 2, 3, 4, 5] as const;
}
