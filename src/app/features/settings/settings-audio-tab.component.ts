import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SettingsService } from '@app/core/services/settings.service';

@Component({
  selector: 'app-settings-audio-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-audio-tab.component.html',
  styleUrl: './settings-tab.component.scss',
})
export class SettingsAudioTabComponent {
  readonly settings = inject(SettingsService);

  pct(value: number): string {
    return `${Math.round(value * 100)}%`;
  }

  onMasterVolume(event: Event): void {
    this.settings.set('masterVolume', +(event.target as HTMLInputElement).value);
  }

  onMusicVolume(event: Event): void {
    this.settings.set('musicVolume', +(event.target as HTMLInputElement).value);
  }

  onSfxVolume(event: Event): void {
    this.settings.set('sfxVolume', +(event.target as HTMLInputElement).value);
  }
}
