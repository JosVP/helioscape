import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { SettingsService } from '@app/core/services/settings.service';
import { SettingsAccessibilityTabComponent } from './settings-accessibility-tab.component';
import { SettingsAudioTabComponent } from './settings-audio-tab.component';
import { SettingsGameplayTabComponent } from './settings-gameplay-tab.component';
import { SettingsVideoTabComponent } from './settings-video-tab.component';

type SettingsTabId = 'audio' | 'video' | 'accessibility' | 'gameplay';

interface Tab {
  id: SettingsTabId;
  label: string;
}

@Component({
  selector: 'app-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SettingsAccessibilityTabComponent,
    SettingsAudioTabComponent,
    SettingsGameplayTabComponent,
    SettingsVideoTabComponent,
  ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  readonly settings = inject(SettingsService);
  readonly closed = output<void>();

  readonly tabs: readonly Tab[] = [
    { id: 'audio', label: 'Audio' },
    { id: 'video', label: 'Video' },
    { id: 'accessibility', label: 'Accessibility' },
    { id: 'gameplay', label: 'Gameplay' },
  ];

  readonly activeTab = signal<SettingsTabId>('audio');
  readonly resetConfirming = signal(false);

  onResetClick(): void {
    this.resetConfirming.set(true);
  }

  onResetConfirm(): void {
    this.settings.resetToDefaults();
    this.resetConfirming.set(false);
  }

  onResetCancel(): void {
    this.resetConfirming.set(false);
  }
}
