// @vitest-environment jsdom
import { signal } from '@angular/core';
import type { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEBUG_CONFIG, DEBUG_MODE_AVAILABLE, DebugService } from '@app/core/services/debug.service';
import debugConfig from '@app/core/config/debug.config.json';
import { AppComponent } from '../../app';

interface RightClickFixture {
  readonly element: HTMLButtonElement;
  readonly native: WritableSignal<boolean>;
}

describe('root right-click modes', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  function setup(native = false): RightClickFixture {
    const nativeEnabled = signal(native);
    TestBed.configureTestingModule({ imports: [AppComponent], providers: [
      provideRouter([]), { provide: DebugService, useValue: {
        enableRightClick: nativeEnabled,
        enableAllClicks: () => false,
      } },
    ] });
    TestBed.createComponent(AppComponent).detectChanges();
    const element = document.createElement('button');
    document.body.append(element);
    return { element, native: nativeEnabled };
  }

  function rightClick(element: HTMLElement): MouseEvent {
    const event = new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, button: 2, clientX: 123, clientY: 234, shiftKey: true,
    });
    element.dispatchEvent(event);
    return event;
  }

  it('maps a right-click to one primary click with coordinates and modifiers', () => {
    const { element } = setup();
    const click = vi.fn();
    const context = vi.fn();
    element.addEventListener('click', click);
    element.addEventListener('contextmenu', context);
    expect(rightClick(element).defaultPrevented).toBe(true);
    expect(click).toHaveBeenCalledOnce();
    expect(click.mock.calls[0][0]).toMatchObject({ button: 0, clientX: 123, clientY: 234, shiftKey: true });
    expect(context).not.toHaveBeenCalled();
  });

  it('allows native right-click without a primary action when the debug feature is enabled', () => {
    const { element } = setup(true);
    const click = vi.fn();
    const context = vi.fn();
    element.addEventListener('click', click);
    element.addEventListener('contextmenu', context);
    expect(rightClick(element).defaultPrevented).toBe(false);
    expect(click).not.toHaveBeenCalled();
    expect(context).toHaveBeenCalledOnce();
  });

  it('reacts to debug flag changes without replacing the root or changing zoom/selection policy', () => {
    const { element, native } = setup();
    expect(rightClick(element).defaultPrevented).toBe(true);
    native.set(true);
    expect(rightClick(element).defaultPrevented).toBe(false);
    for (const key of ['a', '+', '-', '0']) {
      const event = new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it.each(['disabled', 'inert'])('does not activate a %s control through right-click', (kind) => {
    const { element } = setup();
    element.setAttribute(kind, '');
    const click = vi.fn();
    element.addEventListener('click', click);
    expect(rightClick(element).defaultPrevented).toBe(true);
    expect(click).not.toHaveBeenCalled();
  });

  it.each([
    { enabled: false, available: true, rightClick: true },
    { enabled: true, available: false, rightClick: true },
    { enabled: true, available: true, rightClick: false },
    { enabled: true, available: true, rightClick: true },
  ])('respects the real debug master/runtime/feature gates: %o', (mode) => {
    TestBed.configureTestingModule({ imports: [AppComponent], providers: [
      provideRouter([]),
      { provide: DEBUG_CONFIG, useValue: {
          ...debugConfig, enabled: mode.enabled, enableRightClick: mode.rightClick,
          enableAllClicks: false,
        } },
      { provide: DEBUG_MODE_AVAILABLE, useValue: mode.available },
    ] });
    TestBed.createComponent(AppComponent).detectChanges();
    const element = document.createElement('button');
    document.body.append(element);
    expect(rightClick(element).defaultPrevented).toBe(!(mode.enabled && mode.available && mode.rightClick));
  });
});