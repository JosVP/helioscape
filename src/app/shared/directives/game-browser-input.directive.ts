import { DOCUMENT, DestroyRef, Directive, inject } from '@angular/core';
import { DebugService } from '@app/core/services/debug.service';
import { isTextEditingTarget } from '../utils/text-editing-target';

const EDITING_SHORTCUTS = new Set(['a', 'c', 'v', 'x', 'z', 'y']);
const BROWSER_SHORTCUTS = new Set(['r', 'f', 'p', 's', 'd', 'o', 'u', 'n', 't', 'w', 'l',
  '+', '=', '-', '_', '0']);

/** Root-owned native-game input defaults, shared by title and gameplay routes. */
@Directive({
  selector: '[appGameBrowserInput]', standalone: true,
  host: { '[class.disable-all-clicks]': '!debug.enableAllClicks()' },
})
export class GameBrowserInputDirective {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  readonly debug = inject(DebugService);

  constructor() {
    this.listen('keydown', (event) => this.onShortcut(event), true);
    // Capture and non-passive are required to stop browser pinch/trackpad zoom.
    this.listen('wheel', (event) => this.onWheel(event), true);
    this.listen('selectstart', (event) => this.onSelection(event), true);
    this.listen('dragstart', (event) => this.onSelection(event), true);
    this.listen('gesturestart', (event) => {
      if (!this.debug.enableAllClicks()) event.preventDefault();
    }, true);
    this.listen('gesturechange', (event) => {
      if (!this.debug.enableAllClicks()) event.preventDefault();
    }, true);
    this.listen('contextmenu', (event) => this.onContextMenu(event), true);
    this.listen('auxclick', (event) => {
      if (!this.debug.enableAllClicks() && event instanceof MouseEvent && event.button === 1) {
        event.preventDefault();
      }
    }, true);
  }

  private onShortcut(event: Event): void {
    if (this.debug.enableAllClicks()) return;
    if (!(event instanceof KeyboardEvent)) return;
    const key = event.key.toLowerCase();
    const modified = event.ctrlKey || event.metaKey;
    const browserAction = modified && BROWSER_SHORTCUTS.has(key);
    const pageEditing = modified && EDITING_SHORTCUTS.has(key) && !isTextEditingTarget(event);
    const history = event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key);
    if (browserAction || pageEditing || history || ['F3', 'F5', 'F7'].includes(event.key)) {
      event.preventDefault();
    }
  }

  private onWheel(event: Event): void {
    if (this.debug.enableAllClicks()) return;
    if (event instanceof WheelEvent && (event.ctrlKey || event.metaKey)) event.preventDefault();
  }

  private onSelection(event: Event): void {
    if (this.debug.enableAllClicks()) return;
    if (!isTextEditingTarget(event)) event.preventDefault();
  }

  private onContextMenu(event: Event): void {
    if (this.debug.enableAllClicks()) return;
    if (!(event instanceof MouseEvent) || this.debug.enableRightClick()) return;
    event.preventDefault();
    // Consume the original event so canvas context handlers cannot activate the same tile twice.
    event.stopPropagation();
    const target = event.composedPath().find((entry) => entry instanceof Element) ?? event.target;
    if (!(target instanceof Element) || target.closest(':disabled, [inert]')) return;
    target.dispatchEvent(new MouseEvent('click', {
      bubbles: true, cancelable: true, composed: true, button: 0, detail: 1,
      clientX: event.clientX, clientY: event.clientY,
      screenX: event.screenX, screenY: event.screenY,
      ctrlKey: event.ctrlKey, metaKey: event.metaKey, altKey: event.altKey, shiftKey: event.shiftKey,
      view: event.view,
    }));
  }

  private listen(type: string, listener: EventListener, capture = false): void {
    this.document.addEventListener(type, listener, { capture, passive: false });
    this.destroyRef.onDestroy(() => this.document.removeEventListener(type, listener, capture));
  }
}