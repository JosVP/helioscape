import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SettingsService } from '@app/core/services/settings.service';

@Component({
  selector: 'app-settings-video-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-video-tab.component.html',
})
export class SettingsVideoTabComponent {
  readonly settings = inject(SettingsService);

  onFullscreen(event: Event): void {
    this.settings.set('fullscreen', (event.target as HTMLInputElement).checked);
  }

  onVSync(event: Event): void {
    this.settings.set('vsync', (event.target as HTMLInputElement).checked);
  }

  onUiScale(event: Event): void {
    this.settings.set('uiScale', +(event.target as HTMLSelectElement).value);
  }
}
