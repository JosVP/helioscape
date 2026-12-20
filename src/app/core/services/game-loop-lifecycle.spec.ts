// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from './game-loop.service';
import { GameStateService } from './game-state.service';
import { makeGameLoopStateMock } from './game-loop.spec-fixtures';

describe('GameLoop test injector lifecycle', () => {
  let hidden: boolean;

  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.useFakeTimers();
    hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  });

  afterEach(() => {
    // Destroy while listener/timer spies and the old clock environment still exist.
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function setup() {
    const fixture = makeGameLoopStateMock();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
    ] });
    const loop = TestBed.inject(GameLoopService);
    TestBed.tick();
    loop.start();
    return { ...fixture, loop };
  }

  function changeVisibility(value: boolean): void {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.tick();
  }

  it.each([false, true])('removes the exact listener and all timers when destroyed hidden=%s', (value) => {
    hidden = value;
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const { loop, state } = setup();
    const callback = vi.fn();
    loop.scheduleRealTimeTask(1000, callback);
    const registration = add.mock.calls.find(([event]) => event === 'visibilitychange');
    if (!registration) throw new Error('Expected real clock visibility registration');
    expect(state.isPaused()).toBe(value);

    TestBed.resetTestingModule();
    expect(remove).toHaveBeenCalledWith('visibilitychange', registration[1]);
    expect(loop.runId()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    state.setPaused.mockClear();
    changeVisibility(!value);
    changeVisibility(value);
    vi.advanceTimersByTime(4000);
    expect(state.setPaused).not.toHaveBeenCalled();
    expect(state.advanceSimulationMonth).not.toHaveBeenCalled();
    expect(callback).not.toHaveBeenCalled();
  });

  it('cannot notify an old state after replacing the injector with an unrelated partial mock', () => {
    const old = setup();
    TestBed.resetTestingModule();
    old.state.setPaused.mockClear();
    // Partial mocks are valid only in tests that never construct the real clock.
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: { gameYear: () => 2033 } },
    ] });
    TestBed.inject(GameStateService);
    changeVisibility(true);
    changeVisibility(false);
    expect(old.state.setPaused).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('notifies only the live clock after repeated injector replacement', () => {
    const retired = [];
    for (let index = 0; index < 3; index += 1) {
      const fixture = setup();
      fixture.loop.scheduleRealTimeTask(1000, vi.fn());
      TestBed.resetTestingModule();
      fixture.state.setPaused.mockClear();
      retired.push(fixture);
    }
    const live = setup();
    live.state.setPaused.mockClear();
    changeVisibility(true);
    expect(live.state.setPaused).toHaveBeenCalledExactlyOnceWith(true);
    expect(vi.getTimerCount()).toBe(0);
    changeVisibility(false);
    expect(live.state.setPaused).toHaveBeenCalledTimes(2);
    expect(live.state.isPaused()).toBe(false);
    vi.advanceTimersByTime(live.loop.tickMs());
    expect(live.state.advanceSimulationMonth).toHaveBeenCalledTimes(12);
    for (const fixture of retired) {
      expect(fixture.state.setPaused).not.toHaveBeenCalled();
      expect(fixture.state.advanceSimulationMonth).not.toHaveBeenCalled();
    }
  });
});