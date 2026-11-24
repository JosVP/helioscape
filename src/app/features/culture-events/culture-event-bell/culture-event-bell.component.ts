import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { NotificationService } from '@app/core/systems/notification.service';
import { renderCultureText } from '@app/core/systems/culture-event-context';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/**
 * Maximum number of historical (read) events shown in the bell dropdown.
 * Increase to show more history; decrease to keep the panel compact.
 */
export const BELL_HISTORY_DISPLAY_LIMIT = 20;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface BellItem {
  readonly id: string;
  readonly title: string;
  readonly read: boolean;
  readonly source: 'culture' | 'system';
  readonly occurrenceId?: string;
  readonly notificationId?: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

@Component({
  selector: 'app-culture-event-bell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './culture-event-bell.component.html',
  styleUrl: './culture-event-bell.component.scss',
})
export class CultureEventBellComponent {
  private readonly cultureEventService = inject(CultureEventService);
  private readonly notificationService = inject(NotificationService);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  // -------------------------------------------------------------------------
  // UI state
  // -------------------------------------------------------------------------

  readonly dropdownOpen = input(false);
  readonly dropdownOpenChanged = output<boolean>();
  readonly _showOnlyUnread = signal(true);

  // -------------------------------------------------------------------------
  // Computed
  // -------------------------------------------------------------------------

  readonly unreadCount = computed(
    () =>
      this.cultureEventService.notificationQueue().length +
      this.notificationService.unreadNotifications().length,
  );

  /** Unread items: notification-type entries still in the queue. */
  private readonly _unreadItems = computed<BellItem[]>(() =>
    [
      ...this.cultureEventService.notificationQueue().map((e) => ({
        id: `culture:${e.occurrenceId}`,
        source: 'culture' as const,
        occurrenceId: e.occurrenceId,
        title: renderCultureText(this.data.getCultureEvent(e.eventId)?.title ?? e.eventId, e.context),
        read: false,
      })),
      ...this.notificationService.unreadNotifications().map((notification) => ({
        id: `system:${notification.id}`,
        source: 'system' as const,
        notificationId: notification.id,
        title: notification.title,
        read: false,
      })),
    ],
  );

  /** Read items: most recent history first, capped at BELL_HISTORY_DISPLAY_LIMIT. */
  private readonly _readItems = computed<BellItem[]>(() =>
    [...this.gameState.cultureEventHistory()]
      .filter((entry) => entry.resolved)
      .reverse()
      .slice(0, BELL_HISTORY_DISPLAY_LIMIT)
      .map((h) => ({
        id: `culture-history:${h.occurrenceId}`,
        source: 'culture' as const,
        occurrenceId: h.occurrenceId,
        title: renderCultureText(this.data.getCultureEvent(h.eventId)?.title ?? h.eventId, h.context),
        read: true,
      })),
  );

  /** Items shown in the panel depending on the toggle state. */
  readonly displayedItems = computed<BellItem[]>(() =>
    this._showOnlyUnread()
      ? this._unreadItems()
      : [...this._unreadItems(), ...this._readItems()],
  );

  readonly hasItems = computed(() => this.displayedItems().length > 0);

  // -------------------------------------------------------------------------
  // Template callbacks
  // -------------------------------------------------------------------------

  onBellClick(): void {
    this.dropdownOpenChanged.emit(!this.dropdownOpen());
  }

  onToggleFilter(): void {
    this._showOnlyUnread.update((v) => !v);
  }

  onItemClick(item: BellItem): void {
    this.dropdownOpenChanged.emit(false);
    if (item.source === 'culture' && item.occurrenceId) {
      this.cultureEventService.showEvent(item.occurrenceId);
      return;
    }
    if (item.source === 'system' && item.notificationId !== undefined) {
      this.notificationService.markRead(item.notificationId);
    }
  }

}
