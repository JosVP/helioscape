import { Injectable, signal } from '@angular/core';

const DEBUG_STORAGE_KEY = 'helioscape.debug.enabled';

@Injectable({ providedIn: 'root' })
export class DebugService {
  private readonly _debugEnabled = signal<boolean>(this.readInitialValue());
  readonly debugEnabled = this._debugEnabled.asReadonly();

  setDebugEnabled(enabled: boolean): void {
    this._debugEnabled.set(enabled);
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(DEBUG_STORAGE_KEY, enabled ? '1' : '0');
  }

  toggleDebugEnabled(): void {
    this.setDebugEnabled(!this._debugEnabled());
  }

  private readInitialValue(): boolean {
    if (typeof window === 'undefined') return false;
    const fromStorage = window.localStorage.getItem(DEBUG_STORAGE_KEY);
    if (fromStorage === '1') return true;
    if (fromStorage === '0') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }
}
