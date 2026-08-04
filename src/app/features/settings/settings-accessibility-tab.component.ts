import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SettingsService } from '@app/core/services/settings.service';

@Component({
  selector: 'app-settings-accessibility-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-accessibility-tab.component.html',
  styleUrl: './settings-tab.component.scss',
})
export class SettingsAccessibilityTabComponent {
  readonly settings = inject(SettingsService);

  onTextSize(event: Event): void {
    this.settings.set('textSizeMultiplier', +(event.target as HTMLSelectElement).value);
  }

  onColorblind(event: Event): void {
    this.settings.set('colorblindMode', (event.target as HTMLInputElement).checked);
  }

  onReducedMotion(event: Event): void {
    this.settings.set('reducedMotion', (event.target as HTMLInputElement).checked);
  }

  onHighContrast(event: Event): void {
    this.settings.set('highContrast', (event.target as HTMLInputElement).checked);
  }
}
