/// <reference types="vitest/jsdom" />

// Node's built-in storage accessor can shadow jsdom's storage in Vitest.
if (typeof jsdom !== 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: jsdom.window.localStorage,
  });
}
