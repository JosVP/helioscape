import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SettingsService } from '@app/core/services/settings.service';

@Component({
  selector: 'app-settings-gameplay-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-gameplay-tab.component.html',
  styleUrl: './settings-tab.component.scss',
})
export class SettingsGameplayTabComponent {
  readonly settings = inject(SettingsService);

  onAutosaveInterval(event: Event): void {
    this.settings.set('autosaveIntervalYears', +(event.target as HTMLSelectElement).value);
  }

  onConfirmIrreversible(event: Event): void {
    this.settings.set('confirmIrreversible', (event.target as HTMLInputElement).checked);
  }
}
