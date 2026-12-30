// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActivatedRoute, Router } from '@angular/router';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettingsService } from '@app/core/services/settings.service';
import { GameSessionService } from '@app/core/systems/game-session.service';
import { PlanetUnlockService } from '@app/core/systems/planet-unlock.service';
import { GameShellInputService } from './game-shell-input.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { GameShellComponent } from './game-shell.component';
describe('GameShellComponent', () => {
  const interactionLockedSignal = signal(false);
  const isDisplayingCultureEventSignal = signal(false);
  const enableRightClickSignal = signal(false);
  const enableAllClicksSignal = signal(false);
  const mockGameLoop = {
    start: vi.fn(), stop: vi.fn(),
    pause: vi.fn(() => interactionLockedSignal.set(true)),
    resume: vi.fn(() => interactionLockedSignal.set(false)),
  };
  const mockGameState = {
    interactionLocked: interactionLockedSignal.asReadonly(), ensureInitialised: vi.fn(),
    getPlanetUnlockState: vi.fn(() => ({ status: 'unlocked' })),
  };
  const mockRouter = { navigate: vi.fn(() => Promise.resolve(true)) };
  const mockCultureEvents = {
    currentAction: () => ({ occurrenceId: 'ce_test', timelineRevision: 0 }),
    isDisplayingEvent: isDisplayingCultureEventSignal.asReadonly(), closeCurrentEvent: vi.fn(() => isDisplayingCultureEventSignal.set(false)),
  };
  const mockEventBus = {
    planetSelected$: new Subject<string>(),
    researchHubRequested$: new Subject<void>(),
    researchHubFocusRequested$: new Subject<{ nodeId?: string | null }>(),
    lockedPlanetSelected$: new Subject<unknown>(),
  };
  function setup(): GameShellComponent {
    TestBed.configureTestingModule({
      providers: [
        { provide: GameLoopService, useValue: mockGameLoop },
        { provide: GameStateService, useValue: mockGameState },
        { provide: EventBusService, useValue: mockEventBus },
        { provide: AudioService, useValue: { initialise: vi.fn(), playMusic: vi.fn() } },
        { provide: DebugService, useValue: {
          enableRightClick: enableRightClickSignal.asReadonly(),
          enableAllClicks: enableAllClicksSignal.asReadonly(),
        } },
        { provide: SettingsService, useValue: { syncAudioVolumes: vi.fn() } },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
        { provide: GameSessionService, useValue: { enter: () => Promise.resolve() } },
        { provide: PlanetUnlockService, useValue: {} },
        GameShellInputService,
        { provide: CultureEventService, useValue: mockCultureEvents },
        { provide: MoonSystemService, useValue: { isMoon: () => false } },
      ],
    });
    return TestBed.runInInjectionContext(() => new GameShellComponent());
  }
  beforeEach(() => {
    interactionLockedSignal.set(false);
    isDisplayingCultureEventSignal.set(false);
    enableRightClickSignal.set(false);
    enableAllClicksSignal.set(false);
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('opening the pause menu pauses the loop and opens the overlay', () => {
    const component = setup();

    component.openPauseMenu();

    expect(mockGameLoop.pause).toHaveBeenCalledOnce();
    expect(component.isPauseMenuOpen()).toBe(true);
  });

  it('closing the pause menu resumes by default', () => {
    const component = setup();
    component.openPauseMenu();

    component.closePauseMenu();

    expect(mockGameLoop.resume).toHaveBeenCalledOnce();
    expect(component.isPauseMenuOpen()).toBe(false);
  });

  it('returning to title closes without resuming and navigates home', () => {
    const component = setup();
    component.openPauseMenu();

    component.returnToTitle();

    expect(mockGameLoop.resume).not.toHaveBeenCalled();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
  });

  it('completed pause loads reassert the pause lock and keep the menu open', () => {
    const component = setup();
    interactionLockedSignal.set(false);

    component.handlePauseLoadCompleted();

    expect(mockGameLoop.pause).toHaveBeenCalledOnce();
    expect(component.isPauseMenuOpen()).toBe(true);
  });

  it('closes a culture event before closing the research hub or opening pause', () => {
    const component = setup();
    component.isResearchHubOpen.set(true);
    isDisplayingCultureEventSignal.set(true);
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });

    component.onEscape(event);

    expect(mockCultureEvents.closeCurrentEvent).toHaveBeenCalledOnce();
    expect(component.isResearchHubOpen()).toBe(true);
    expect(component.isPauseMenuOpen()).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });

  it('closes research before opening the pause menu, then opens pause when clear', () => {
    const component = setup();
    component.isResearchHubOpen.set(true);

    component.onEscape(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(component.isResearchHubOpen()).toBe(false);
    expect(component.isPauseMenuOpen()).toBe(false);

    component.onEscape(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(component.isPauseMenuOpen()).toBe(true);
  });

  it('closes Dyson coverage and notifications before pausing', () => {
    const component = setup();
    component.isDysonCoverageOpen.set(true);
    component.isNotificationsOpen.set(true);

    component.onEscape(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(component.isDysonCoverageOpen()).toBe(false);
    expect(component.isNotificationsOpen()).toBe(true);
    expect(component.isPauseMenuOpen()).toBe(false);

    component.onEscape(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(component.isNotificationsOpen()).toBe(false);
    expect(component.isPauseMenuOpen()).toBe(false);
  });

  it('returns from Mercury to the orrery before opening pause', () => {
    const component = setup();
    component.activeView.set('mercury');

    component.onEscape(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));

    expect(component.activeView()).toBe('orrery');
    expect(component.isPauseMenuOpen()).toBe(false);
  });

  it('closes Sun focus before opening the pause menu', () => {
    const component = setup();
    component.isSunFocused.set(true);
    component.isSunPanelOpen.set(true);

    component.onEscape(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));

    expect(component.isSunFocused()).toBe(false);
    expect(component.isSunPanelOpen()).toBe(false);
    expect(component.isPauseMenuOpen()).toBe(false);
  });

  it('changes overview zoom and closes an open planet panel', () => {
    const component = setup();
    component.selectedPlanetId.set('earth');
    component.focusedPlanetId.set('earth');

    component.setOrreryZoom('outer');

    expect(component.orreryZoom()).toBe('outer');
    expect(component.selectedPlanetId()).toBeNull();
    expect(component.focusedPlanetId()).toBeNull();
  });

  it('re-selecting the already focused orrery planet keeps the panel open', () => {
    const component = setup();
    component.ngOnInit();
    component.activeView.set('orrery');
    component.selectedPlanetId.set('earth');
    component.focusedPlanetId.set('earth');

    mockEventBus.planetSelected$.next('earth');

    expect(component.selectedPlanetId()).toBe('earth');
    expect(component.focusedPlanetId()).toBe('earth');
  });
});
