import { Injectable, inject } from '@angular/core';
import { AudioService } from '@app/core/services/audio.service';
import { SettingsService } from '@app/core/services/settings.service';

/** Shell-scoped first-gesture audio policy. Browser defaults belong to the app root. */
@Injectable()
export class GameShellInputService {
  private readonly audio = inject(AudioService);
  private readonly settings = inject(SettingsService);
  private audioInitialised = false;

  onFirstInteraction(): void {
    if (this.audioInitialised) return;
    this.audioInitialised = true;
    this.audio.initialise();
    this.settings.syncAudioVolumes();
    this.audio.playMusic('space_ambient');
  }
}