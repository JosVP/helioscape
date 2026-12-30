// @vitest-environment jsdom
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SaveService } from '@app/core/services/save.service';
import { SettingsService } from '@app/core/services/settings.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { GameSessionService } from '@app/core/systems/game-session.service';
import { GameStartupService } from '@app/core/systems/game-startup.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { PlanetUnlockService } from '@app/core/systems/planet-unlock.service';
import { GameShellComponent } from './game-shell.component';
import { GameShellInputService } from './game-shell-input.service';

describe('shell persistence feedback', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function setup(slot: string | null, rejects = false) {
    const enterGame = vi.fn().mockResolvedValue(false);
    if (rejects) enterGame.mockRejectedValue(new Error('initialization'));
    const save = vi.fn().mockResolvedValue(true);
    const start = vi.fn();
    const launched = signal(false);
    const confirmMercuryLaunch = vi.fn(() => { launched.set(true); return true; });
    TestBed.configureTestingModule({ imports: [GameShellComponent], providers: [
      { provide: GameLoopService, useValue: { start, stop: vi.fn(), runId: () => null, resume: vi.fn(),
        tickCssDuration: () => '2000ms' } },
      { provide: GameStateService, useValue: { gameYear: signal(2040), currentSaveSlot: () => 2,
        interactionLocked: () => false, mercuryMissionLaunched: launched, timelineRevision: () => 7,
        isPaused: () => false } },
      { provide: PlanetUnlockService, useValue: {
        mercuryLaunch: () => ({ displayName: 'Launch Mercury Mission' }), confirmMercuryLaunch,
      } },
      { provide: SaveService, useValue: { save, autosave: vi.fn(), timelineRevision: signal(0) } },
      { provide: SettingsService, useValue: { autosaveIntervalYears: signal(10) } },
      { provide: GameStartupService, useValue: { enterGame } },
      { provide: CultureEventService, useValue: { isDisplayingEvent: () => false } },
      { provide: MoonSystemService, useValue: { isMoon: () => false } },
      { provide: Router, useValue: { navigate: vi.fn().mockResolvedValue(true) } },
      { provide: ActivatedRoute, useValue: { snapshot: {
        queryParamMap: convertToParamMap(slot === null ? {} : { slot }),
      } } },
    ] });
    TestBed.overrideComponent(GameShellComponent, { set: {
      imports: [], schemas: [NO_ERRORS_SCHEMA],
      providers: [GameSessionService, { provide: GameShellInputService,
        useValue: { onFirstInteraction: vi.fn() } }],
    } });
    const fixture = TestBed.createComponent(GameShellComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, save, start, enterGame, confirmMercuryLaunch };
  }

  it.each(['2', null])('shows an unsaved warning for entry with slot=%s and safely retries', async (slot) => {
    const { fixture, save, start, enterGame } = await setup(slot);
    const host: HTMLElement = fixture.nativeElement;
    expect(enterGame).toHaveBeenCalledWith(slot);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('without a saved timeline');
    expect(host.querySelector('app-hud')).not.toBeNull();
    expect(start).not.toHaveBeenCalled();
    host.querySelector<HTMLButtonElement>('.game-shell__persistence button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(save).toHaveBeenCalledWith(2);
    expect(enterGame).toHaveBeenCalledOnce();
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it('commits the displayed timeline from the opening button before starting the clock', async () => {
    const { fixture, start, confirmMercuryLaunch } = await setup('2');
    const host: HTMLElement = fixture.nativeElement;
    const button = host.querySelector<HTMLButtonElement>('.game-shell__launch button');
    expect(button?.textContent).toContain('Confirm launch');
    button?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(confirmMercuryLaunch).toHaveBeenCalledExactlyOnceWith(7);
    expect(start).toHaveBeenCalledOnce();
    expect(host.querySelector('.game-shell__launch')).toBeNull();
  });

  it('keeps partially initialized gameplay hidden after a startup rejection', async () => {
    const { fixture, start } = await setup('2', true);
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('cannot begin');
    expect(host.querySelector('app-hud')).toBeNull();
    expect(start).not.toHaveBeenCalled();
    expect(fixture.componentInstance.session.busy()).toBe(false);
  });

  it('places the notifications trigger in the bottom bar only', async () => {
    const { fixture } = await setup(null);
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-resource-bar > app-culture-event-bell')).not.toBeNull();
    expect(host.querySelectorAll('app-culture-event-bell')).toHaveLength(1);
  });
});