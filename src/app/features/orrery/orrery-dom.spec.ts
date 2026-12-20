// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { addOrreryCanvasListeners, removeOrreryCanvasListeners } from './orrery-dom';
import type { OrreryCanvasHandlers } from './orrery-dom';

describe('Orrery canvas listeners', () => {
  it('removes all interaction handlers after repeated setup and teardown', () => {
    const canvas = document.createElement('canvas');
    const handlers: OrreryCanvasHandlers = {
      click: vi.fn(),
      pointerDown: vi.fn(),
      pointerMove: vi.fn(),
      pointerUp: vi.fn(),
      pointerCancel: vi.fn(),
      pointerLeave: vi.fn(),
    };
    const events = ['click', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'];

    for (let cycle = 1; cycle <= 3; cycle += 1) {
      addOrreryCanvasListeners(canvas, handlers);
      events.forEach((event) => canvas.dispatchEvent(new Event(event)));
      Object.values(handlers).forEach((handler) => expect(handler).toHaveBeenCalledTimes(cycle));
      removeOrreryCanvasListeners(canvas, handlers);
      events.forEach((event) => canvas.dispatchEvent(new Event(event)));
      Object.values(handlers).forEach((handler) => expect(handler).toHaveBeenCalledTimes(cycle));
    }
  });
});
