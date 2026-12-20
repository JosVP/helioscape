import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { SaveService } from '@app/core/services/save.service';
import type { SlotInfo } from '@app/core/services/save.service';
import { SaveSlotPanelComponent, SaveSlotMode } from './save-slot-panel/save-slot-panel.component';
import { SettingsComponent } from '../settings/settings.component';

interface RecentSlot {
  slot: number;
  info: SlotInfo;
}

@Component({
  selector: 'app-title-screen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SaveSlotPanelComponent, SettingsComponent],
  templateUrl: './title-screen.component.html',
  styleUrl: './title-screen.component.scss',
})
export class TitleScreenComponent implements AfterViewInit {
  private readonly saveService = inject(SaveService);
  private readonly router = inject(Router);

  // Async-resolved save state — start false so Continue is hidden until we know.
  private readonly _hasSave = signal(false);
  private readonly _mostRecentSlot = signal<RecentSlot | null>(null);
  private readonly hasStoredSlots = signal(false);
  readonly readingSaves = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  // Overlay visibility
  readonly showSavePanel = signal(false);
  readonly saveMode = signal<SaveSlotMode>('LOAD');
  readonly showSettings = signal(false);

  // CSS initial-load animation trigger
  readonly loaded = signal(false);

  // Public readonly projections used in the template
  readonly hasSave = this._hasSave.asReadonly();
  readonly mostRecentSlot = this._mostRecentSlot.asReadonly();

  constructor() {
    void this.refreshSaveSummary();
  }

  async refreshSaveSummary(): Promise<void> {
    try {
      const infos = await this.saveService.getAllSlotInfos();
      this.hasStoredSlots.set(infos.some((info) => info.exists || info.error));
      const occupied = infos
        .map((info, slot) => ({ slot, info }))
        .filter((pair) => pair.info.exists && !pair.info.error);
      this._hasSave.set(occupied.length > 0);
      if (occupied.length === 0) {
        this._mostRecentSlot.set(null);
        return;
      }
      const recent = occupied.reduce((a, b) =>
        (a.info.saveTimestamp ?? 0) >= (b.info.saveTimestamp ?? 0) ? a : b
      );
      this._mostRecentSlot.set(recent);
    } catch {
      this.hasStoredSlots.set(true);
      this.error.set('We cannot read our saves. Open Load Game to check storage access.');
    } finally { this.readingSaves.set(false); }
  }

  ngAfterViewInit(): void {
    // Defer one microtask so Angular has painted the initial frame, making the
    // opacity 0 → 1 transition visible rather than skipped.
    Promise.resolve().then(() => this.loaded.set(true));
  }

  onNewGame(): void {
    if (this.readingSaves() || this.busy()) return;
    if (this.hasStoredSlots()) {
      this.saveMode.set('NEW_GAME');
      this.showSavePanel.set(true);
    } else {
      void this.enterNewGame();
    }
  }

  private async enterNewGame(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      if (!await this.router.navigate(['/game'], { queryParams: { slot: 1 } })) {
        this.error.set('We cannot open this timeline. Please try again.');
      }
    } catch { this.error.set('We cannot open this timeline. Please try again.'); }
    finally { this.busy.set(false); }
  }

  onContinue(): void {
    const recent = this._mostRecentSlot();
    if (!recent || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    void this.saveService.load(recent.slot).then(async (loaded) => {
      if (!loaded) {
        this.error.set(this.saveService.error?.() ?? 'We cannot load this save. Please try again.');
        await this.refreshSaveSummary();
      } else if (await this.router.navigate(['/game']) === false) {
        this.error.set('We cannot open this timeline. Please try again.');
      }
    }).catch(() => this.error.set('We cannot load this save. Please try again.'))
      .finally(() => this.busy.set(false));
  }

  onLoadGame(): void {
    this.saveMode.set('LOAD');
    this.showSavePanel.set(true);
  }

  onDeleteSave(): void {
    this.saveMode.set('DELETE');
    this.showSavePanel.set(true);
  }

  onOptions(): void {
    this.showSettings.set(true);
  }

  onQuit(): void {
    // NOTE: window.close() is blocked by browsers unless the page was script-opened.
    // Tauri will provide a proper app.exit() — wire that up in the Tauri integration block.
    window.close();
  }

  onPanelClosed(): void {
    this.showSavePanel.set(false);
    void this.refreshSaveSummary();
  }

  onLoadCompleted(): void {
    this.showSavePanel.set(false);
    this.busy.set(true);
    this.error.set(null);
    void this.router.navigate(['/game']).then((navigated) => {
      if (navigated === false) this.error.set('We load this timeline, but cannot open it. Please try again.');
    }).catch(() => this.error.set('We load this timeline, but cannot open it. Please try again.'))
      .finally(() => this.busy.set(false));
  }

  onSettingsClosed(): void {
    this.showSettings.set(false);
  }
}
