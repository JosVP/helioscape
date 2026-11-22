// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioService } from '@app/core/services/audio.service';
import { SettingsService } from '@app/core/services/settings.service';
import { GameShellInputService } from './game-shell-input.service';
import { GameShellComponent } from './game-shell.component';

describe('shell user-gesture audio and Escape policy', () => {
  afterEach(() => TestBed.resetTestingModule());
  function setup() {
    const initialise = vi.fn();
    const playMusic = vi.fn();
    const syncAudioVolumes = vi.fn();
    TestBed.configureTestingModule({ providers: [
      GameShellInputService,
      { provide: AudioService, useValue: { initialise, playMusic } },
      { provide: SettingsService, useValue: { syncAudioVolumes } },
    ] });
    return { service: TestBed.inject(GameShellInputService),
      initialise, playMusic, syncAudioVolumes };
  }

  it('does not leave Mercury or change overlays after a child handles Escape', () => {
    const activeView = signal<'orrery' | 'mercury'>('mercury');
    const isPauseMenuOpen = vi.fn(() => false);
    const shell = { activeView, isPauseMenuOpen } as unknown as GameShellComponent;
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    event.preventDefault();
    GameShellComponent.prototype.onEscape.call(shell, event);
    expect(activeView()).toBe('mercury');
    expect(isPauseMenuOpen).not.toHaveBeenCalled();
  });

  it('initializes audio once and only after the explicit first-interaction handler', () => {
    const context = setup();
    expect(context.initialise).not.toHaveBeenCalled();
    context.service.onFirstInteraction();
    context.service.onFirstInteraction();
    expect(context.initialise).toHaveBeenCalledOnce();
    expect(context.syncAudioVolumes).toHaveBeenCalledOnce();
    expect(context.playMusic).toHaveBeenCalledWith('space_ambient');
  });
});