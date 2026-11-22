// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DebugService } from '@app/core/services/debug.service';
import { AppComponent } from '../../app';

describe('root native-game browser input policy', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [AppComponent], providers: [
    provideRouter([]), { provide: DebugService, useValue: {
      enableRightClick: () => false,
      enableAllClicks: () => false,
    } },
  ] }));
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  function mount(): void {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
  }

  function target(tag = 'div'): HTMLElement {
    const element = document.createElement(tag);
    document.body.append(element);
    return element;
  }

  function key(element: HTMLElement, init: KeyboardEventInit): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event);
    return event;
  }

  it.each(['a', 'c', 'v', 'x', 'z', 'y', '+', '=', '-', '_', '0', 'f', 'p', 's', 'd', 'o', 'u'])
  ('blocks page-level Ctrl/Meta+%s on the title route too', (shortcut) => {
    mount();
    for (const modifiers of [{ ctrlKey: true }, { metaKey: true }]) {
      expect(key(target(), { key: shortcut, ...modifiers }).defaultPrevented).toBe(true);
    }
  });

  it.each(['input', 'textarea', 'editable', 'editable-child', 'plaintext-only'])
  ('preserves editing in %s but not browser zoom/refresh', (kind) => {
    mount();
    const element = target(['input', 'textarea'].includes(kind) ? kind : 'div');
    if (kind.includes('editable') || kind === 'plaintext-only') {
      element.setAttribute('contenteditable', kind === 'plaintext-only' ? 'plaintext-only' : 'true');
    }
    const child = document.createElement('span');
    if (kind === 'editable-child') element.append(child);
    const input = kind === 'editable-child' ? child : element;
    for (const shortcut of ['a', 'c', 'v', 'x', 'z', 'y']) {
      for (const modifiers of [{ ctrlKey: true }, { metaKey: true }]) {
        expect(key(input, { key: shortcut, ...modifiers }).defaultPrevented).toBe(false);
      }
    }
    for (const shortcut of ['+', '-', '0', 'r']) {
      expect(key(input, { key: shortcut, ctrlKey: true }).defaultPrevented).toBe(true);
    }
    for (const type of ['selectstart', 'dragstart']) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
  });

  it.each(['button', 'select', 'checkbox', 'range', 'disabled', 'editable-false'])
  ('does not mistake %s for an editor', (kind) => {
    mount();
    const tag = ['button', 'select'].includes(kind) ? kind : kind === 'editable-false' ? 'div' : 'input';
    const element = target(tag);
    if (element instanceof HTMLInputElement) element.type = kind;
    if (kind === 'disabled') element.setAttribute('disabled', '');
    if (kind === 'editable-false') element.setAttribute('contenteditable', 'false');
    expect(key(element, { key: 'a', ctrlKey: true }).defaultPrevented).toBe(true);
  });

  it('blocks selection and native dragging without blocking game pointer actions', () => {
    mount();
    const element = target('button');
    const click = vi.fn();
    element.addEventListener('click', click);
    for (const type of ['selectstart', 'dragstart']) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    element.click();
    expect(click).toHaveBeenCalledOnce();
  });

  it('blocks Ctrl/Meta wheel zoom using a capture, non-passive listener; preserves ordinary scrolling', () => {
    const listen = vi.spyOn(document, 'addEventListener');
    mount();
    expect(listen).toHaveBeenCalledWith('wheel', expect.any(Function), { capture: true, passive: false });
    listen.mockRestore();
    const element = target('canvas');
    element.addEventListener('wheel', (event) => event.stopPropagation());
    for (const modifiers of [{ ctrlKey: true }, { metaKey: true }]) {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...modifiers });
      element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    const ordinary = new WheelEvent('wheel', { bubbles: true, cancelable: true });
    element.dispatchEvent(ordinary);
    expect(ordinary.defaultPrevented).toBe(false);
  });

  it('protects refresh/history, preserves gameplay keys and does not stop propagation', () => {
    mount();
    const element = target();
    const handler = vi.fn();
    element.addEventListener('keydown', handler);
    for (const shortcut of [{ key: 'F5' }, { key: 'R', ctrlKey: true, shiftKey: true },
      { key: 'r', metaKey: true }, { key: 'ArrowLeft', altKey: true }, { key: 'ArrowRight', altKey: true }]) {
      expect(key(element, shortcut).defaultPrevented).toBe(true);
    }
    for (const shortcut of ['Escape', 'Tab', 'm', 'ArrowRight']) {
      expect(key(element, { key: shortcut }).defaultPrevented).toBe(false);
    }
    expect(handler).toHaveBeenCalledTimes(9);
  });

  it('blocks middle-click browser actions and Safari pinch gesture defaults', () => {
    mount();
    for (const type of ['auxclick', 'gesturestart', 'gesturechange']) {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 1 });
      target('a').dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it('removes all document listeners on root destruction', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const element = target();
    expect(key(element, { key: 'a', ctrlKey: true }).defaultPrevented).toBe(true);
    fixture.destroy();
    expect(key(element, { key: 'a', ctrlKey: true }).defaultPrevented).toBe(false);
    for (const type of ['wheel', 'selectstart', 'dragstart', 'contextmenu', 'auxclick', 'gesturestart', 'gesturechange']) {
      const event = type === 'wheel' ? new WheelEvent(type, { bubbles: true, cancelable: true, ctrlKey: true })
        : new MouseEvent(type, { bubbles: true, cancelable: true, button: 1 });
      element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
  });
});