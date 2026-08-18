import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { SaveService } from '@app/core/services/save.service';
import { CultureEventBellComponent } from '@app/features/culture-events/culture-event-bell/culture-event-bell.component';
import { TimeControlsComponent } from './time-controls/time-controls.component';
import { YearLabelComponent } from './year-label/year-label.component';
import type { OrreryOverviewZoom } from '@app/features/orrery/orrery-overview-camera';

/** How long (ms) the autosave indicator remains visible after an autosave completes. */
const AUTOSAVE_VISIBLE_MS = 2500;

/**
 * HudComponent — persistent top-bar overlay shown during gameplay.
 *
 * Layout: [menu] ——— [year] ——— [time controls]
 * An "Autosaved ✓" indicator fades in/out whenever SaveService.autosaveCompleted fires.
 *
 * NOTE: The setTimeout here is a UI-only dismiss timer, not game logic — this is the only
 * acceptable use of setTimeout in a component (same pattern as initial-load in ARCHITECTURE.md).
 *
 */
@Component({
  selector: 'app-hud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [YearLabelComponent, TimeControlsComponent, CultureEventBellComponent],
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.scss',
})
export class HudComponent {
  private readonly saveService = inject(SaveService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pauseRequested = output<void>();
  readonly notificationsOpen = input(false);
  readonly notificationsOpenChanged = output<boolean>();
  readonly orreryZoom = input<OrreryOverviewZoom>('inner');
  readonly selectedBodyId = input<string | null>(null);
  readonly orreryZoomChanged = output<OrreryOverviewZoom>();
  readonly showAutosave = signal(false);

  private autosaveTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * Captures the initial autosaveCompleted counter value so the effect can
   * distinguish the first (no-op) run from a real autosave increment.
   */
  private lastAutosaveCount: number;

  constructor() {
    this.lastAutosaveCount = this.saveService.autosaveCompleted();

    effect(() => {
      const count = this.saveService.autosaveCompleted(); // reactive dependency
      untracked(() => {
        // Skip the synchronous initial run — only react to actual autosave events.
        if (count === this.lastAutosaveCount) return;
        this.lastAutosaveCount = count;

        if (this.autosaveTimer !== null) {
          clearTimeout(this.autosaveTimer);
        }
        this.showAutosave.set(true);
        this.autosaveTimer = setTimeout(() => {
          this.showAutosave.set(false);
          this.autosaveTimer = null;
        }, AUTOSAVE_VISIBLE_MS);
      });
    });

    this.destroyRef.onDestroy(() => {
      if (this.autosaveTimer !== null) {
        clearTimeout(this.autosaveTimer);
      }
    });
  }
}
