import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { NotificationService } from '@app/core/systems/notification.service';
import { renderCultureText } from '@app/core/systems/culture-event-context';
import { CultureEventTimers } from '@app/core/systems/culture-event-timers';

interface ToastBase {
  readonly id: number;
  readonly title: string;
  readonly hint: string;
  visible: boolean;
  dismissing: boolean;
}
interface CultureToastItem extends ToastBase { readonly source: 'culture'; readonly occurrenceId: string; }
interface SystemToastItem extends ToastBase { readonly source: 'system'; readonly notificationId: number; }
type ToastItem = CultureToastItem | SystemToastItem;
type ToastSource = Pick<CultureToastItem, 'source' | 'occurrenceId' | 'title'>
  | Pick<SystemToastItem, 'source' | 'notificationId' | 'title'>;

/** Duration the toast stays fully visible before auto-dismissing (ms). */
const TOAST_DURATION_MS = 8000;
/** Duration of the collapse animation (ms) — must match SCSS transition on wrapper. */
const COLLAPSE_MS = 350;

let _nextId = 0;

@Component({
  selector: 'app-culture-event-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './culture-event-toast.component.html',
  styleUrl: './culture-event-toast.component.scss',
})
export class CultureEventToastComponent {
  private readonly cultureEventService = inject(CultureEventService);
  private readonly notificationService = inject(NotificationService);
  private readonly data = inject(DataService);
  private readonly gameState = inject(GameStateService);
  private readonly gameLoop = inject(GameLoopService);

  readonly _toasts = signal<ToastItem[]>([]);

  private cultureIds = new Set<string>();
  private systemIds = new Set<number>();
  private revision = this.gameState.timelineRevision();
  private readonly timers = new CultureEventTimers(inject(DestroyRef), () => this.gameLoop,
    () => this.gameState.timelineRevision());

  constructor() {
    // Watch only notification-type queue entries (text-only, non-priority).
    // Auto-show events (priority / has choices) appear directly as cards.
    effect(() => {
      const notifications = this.cultureEventService.notificationQueue();
      this.gameState.timelineRevision();
      untracked(() => {
        this.reconcileTimeline();
        for (const newest of notifications) {
          if (this.cultureIds.has(newest.occurrenceId)) continue;
          const def = this.data.getCultureEvent(newest.eventId);
          if (def) {
            this._spawnToast({ source: 'culture', occurrenceId: newest.occurrenceId,
              title: renderCultureText(def.title, newest.context) });
          }
        }
        this.cultureIds = new Set(notifications.map(item => item.occurrenceId));
      });
    });

    effect(() => {
      const notifications = this.notificationService.unreadNotifications();
      this.gameState.timelineRevision();
      untracked(() => {
        this.reconcileTimeline();
        for (const newest of notifications) {
          if (this.systemIds.has(newest.id)) continue;
          this._spawnToast({
            source: 'system',
            notificationId: newest.id,
            title: newest.title,
          });
        }
        this.systemIds = new Set(notifications.map(item => item.id));
      });
    });
  }

  onToastClick(toast: ToastItem): void {
    this.reconcileTimeline();
    if (!this._toasts().some(item => item.id === toast.id)) return;
    this._dismissToast(toast.id);
    if (toast.source === 'culture') {
      this.cultureEventService.showEvent(toast.occurrenceId);
      return;
    }
    this.notificationService.markRead(toast.notificationId);
  }

  private _spawnToast(item: ToastSource): void {
    const id = _nextId++;
    const toast: ToastItem =
      item.source === 'culture'
        ? {
            id,
            source: 'culture',
            occurrenceId: item.occurrenceId,
            title: item.title,
            hint: 'Click to open',
            visible: false,
            dismissing: false,
          }
        : {
            id,
            source: 'system',
            notificationId: item.notificationId,
            title: item.title,
            hint: 'Click to dismiss',
            visible: false,
            dismissing: false,
          };

    this._toasts.update((list) => [...list, toast]);

    // Ramp in on next microtask so the element is in the DOM before transition.
    this.timers.schedule(`${id}:ramp`, () => {
      this._toasts.update((list) =>
        list.map((t) => (t.id === id ? { ...t, visible: true } : t)),
      );
    }, 0);

    // Auto-dismiss after hold duration.
    this.timers.schedule(`${id}:dismiss`, () => this._dismissToast(id), TOAST_DURATION_MS);
  }

  private _dismissToast(id: number): void {
    this.timers.clear(`${id}:ramp`);
    this.timers.clear(`${id}:dismiss`);

    // Phase 1: fade out (opacity).
    this._toasts.update((list) =>
      list.map((t) => (t.id === id ? { ...t, visible: false } : t)),
    );

    // Phase 2: trigger grid-row collapse one tick after fade starts.
    this.timers.schedule(`${id}:collapse`, () => {
      this._toasts.update((list) =>
        list.map((t) => (t.id === id ? { ...t, dismissing: true } : t)),
      );
    }, 0);

    // Phase 3: remove from DOM after collapse animation completes.
    this.timers.schedule(`${id}:remove`, () => {
      this._toasts.update((list) => list.filter((t) => t.id !== id));
    }, COLLAPSE_MS);

  }

  private reconcileTimeline(): void {
    const revision = this.gameState.timelineRevision();
    if (revision === this.revision) return;
    this.revision = revision;
    this.timers.clearAll();
    this._toasts.set([]);
    this.cultureIds = new Set(this.cultureEventService.notificationQueue().map(item => item.occurrenceId));
    this.systemIds = new Set(this.notificationService.unreadNotifications().map(item => item.id));
  }
}
