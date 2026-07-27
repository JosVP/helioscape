import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { MercuryOnboardingModalContent } from '@app/core/models';

@Component({
  selector: 'app-mercury-onboarding-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mercury-onboarding-modal.component.html',
  styleUrl: './mercury-onboarding-modal.component.scss',
})
export class MercuryOnboardingModalComponent {
  readonly content = input.required<MercuryOnboardingModalContent>();
  readonly confirmed = output<void>();
}
