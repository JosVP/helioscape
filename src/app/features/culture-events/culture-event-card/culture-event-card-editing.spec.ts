// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CultureEventCardComponent } from './culture-event-card.component';

describe('culture card respects genuine text editing', () => {
  afterEach(() => document.body.replaceChildren());

  it.each(['input', 'textarea', 'contenteditable'])('does not capture Space/Enter/Tab from %s', (kind) => {
    const eventGetter = vi.fn();
    const card = { isVisible: () => true, event: eventGetter } as unknown as CultureEventCardComponent;
    const target = document.createElement(kind === 'contenteditable' ? 'div' : kind);
    if (kind === 'contenteditable') target.setAttribute('contenteditable', 'true');
    target.addEventListener('keydown', (event) => CultureEventCardComponent.prototype.onKeyDown.call(card, event));
    document.body.append(target);
    for (const key of [' ', 'Enter', 'Tab']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(eventGetter).not.toHaveBeenCalled();
  });

  it('does not act on a shortcut already handled by the game', () => {
    const eventGetter = vi.fn();
    const card = { isVisible: () => true, event: eventGetter } as unknown as CultureEventCardComponent;
    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    event.preventDefault();
    CultureEventCardComponent.prototype.onKeyDown.call(card, event);
    expect(eventGetter).not.toHaveBeenCalled();
  });
});