// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@app/core/models/settings.model';
import { AudioService } from '@app/core/services/audio.service';
import { SettingsService } from '@app/core/services/settings.service';
import { SettingsAccessibilityTabComponent } from '@app/features/settings/settings-accessibility-tab.component';
import { SettingsVideoTabComponent } from '@app/features/settings/settings-video-tab.component';
import { applySettingsPresentation } from './settings-presentation';

describe('settings presentation', () => {
  const root = document.documentElement;
  const initialStyle = root.getAttribute('style');
  const initialClass = root.className;
  const initialBodyStyle = document.body.getAttribute('style');
  const initialStorage = localStorage.getItem('helioscape_settings');

  afterEach(() => {
    TestBed.resetTestingModule();
    root.className = initialClass;
    if (initialStyle === null) root.removeAttribute('style');
    else root.setAttribute('style', initialStyle);
    if (initialBodyStyle === null) document.body.removeAttribute('style');
    else document.body.setAttribute('style', initialBodyStyle);
    if (initialStorage === null) localStorage.removeItem('helioscape_settings');
    else localStorage.setItem('helioscape_settings', initialStorage);
  });

  function setup(): SettingsService {
    localStorage.removeItem('helioscape_settings');
    TestBed.configureTestingModule({ providers: [
      { provide: AudioService, useValue: { isInitialised: () => false, setVolumes: vi.fn() } },
    ] });
    return TestBed.inject(SettingsService);
  }

  it('applies text scale independently of interface zoom and accessibility classes', () => {
    applySettingsPresentation({ ...DEFAULT_SETTINGS, uiScale: 2, textSizeMultiplier: 1.5,
      highContrast: true, reducedMotion: true, colorblindMode: true });
    expect(root.style.getPropertyValue('--text-size-multiplier')).toBe('1.5');
    expect(root.style.getPropertyValue('--ui-scale')).toBe('2');
    expect(document.body.style.getPropertyValue('zoom')).toBe('2');
    for (const name of ['high-contrast', 'reduced-motion', 'colorblind']) {
      expect(root.classList.contains(name)).toBe(true);
    }
    applySettingsPresentation(DEFAULT_SETTINGS);
    expect(root.style.getPropertyValue('--text-size-multiplier')).toBe('1');
    expect(root.classList.contains('high-contrast')).toBe(false);
  });

  it('updates shared typography immediately and resets to normal without changing UI scale', () => {
    const settings = setup();
    settings.set('uiScale', 1.25);
    settings.set('textSizeMultiplier', 1.5);
    expect(root.style.getPropertyValue('--text-size-multiplier')).toBe('1.5');
    expect(root.style.getPropertyValue('--ui-scale')).toBe('1.25');
    settings.resetToDefaults();
    expect(root.style.getPropertyValue('--text-size-multiplier')).toBe('1');
  });

  it('applies persisted text scale on service creation', () => {
    TestBed.configureTestingModule({ providers: [
      { provide: AudioService, useValue: { isInitialised: () => false } },
    ] });
    localStorage.setItem('helioscape_settings', JSON.stringify({ ...DEFAULT_SETTINGS, textSizeMultiplier: 1.25 }));
    expect(TestBed.inject(SettingsService).textSizeMultiplier()).toBe(1.25);
    expect(root.style.getPropertyValue('--text-size-multiplier')).toBe('1.25');
  });

  it.each([1, 1.25, 1.5, 2])('renders UI scale %s as a selected option', (scale) => {
    const settings = setup();
    settings.set('uiScale', scale);
    const fixture = TestBed.createComponent(SettingsVideoTabComponent);
    fixture.detectChanges();
    const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('#ui-scale');
    expect(select?.value).toBe(String(scale));
    expect(select?.selectedIndex).toBeGreaterThanOrEqual(0);
    settings.resetToDefaults();
    fixture.detectChanges();
    expect(select?.value).toBe('1');
  });

  it.each([1, 1.25, 1.5])('renders and changes text scale %s through the native select', (scale) => {
    const settings = setup();
    settings.set('textSizeMultiplier', scale);
    const fixture = TestBed.createComponent(SettingsAccessibilityTabComponent);
    fixture.detectChanges();
    const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('#text-size');
    if (!select) throw new Error('Expected text-size select');
    expect(select.value).toBe(String(scale));
    select.value = '1.25';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(settings.textSizeMultiplier()).toBe(1.25);
    expect(root.style.getPropertyValue('--text-size-multiplier')).toBe('1.25');
    settings.resetToDefaults();
    fixture.detectChanges();
    expect(select.value).toBe('1');
  });
});