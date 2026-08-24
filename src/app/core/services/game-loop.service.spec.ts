// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from './game-loop.service';
import { GameStateService } from './game-state.service';

describe('GameLoopService', () => {
  const gameSpeedSignal = signal<1 | 4 | 10 | 25>(1);
  const isPausedSignal = signal(false);
  const mockGameState = {
    gameSpeed: gameSpeedSignal.asReadonly(),
    isPaused: isPausedSignal.asReadonly(),
    setPaused: vi.fn((paused: boolean) => isPausedSignal.set(paused)),
    setSpeed: vi.fn((speed: 1 | 4 | 10 | 25) => gameSpeedSignal.set(speed)),
    advanceYear: vi.fn(),
  };

  function setup(): GameLoopService {
    TestBed.configureTestingModule({
      providers: [
        GameLoopService,
        { provide: GameStateService, useValue: mockGameState },
      ],
    });
    return TestBed.inject(GameLoopService);
  }

  beforeEach(() => {
    vi.useFakeTimers();
    gameSpeedSignal.set(1);
    isPausedSignal.set(false);
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('advances years after start at the current cadence', () => {
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).toHaveBeenCalledTimes(1);
  });

  it('advances four years per second at 4× speed', () => {
    gameSpeedSignal.set(4);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).toHaveBeenCalledTimes(4);
  });

  it('advances ten years per base game-year duration at 10x speed', () => {
    gameSpeedSignal.set(10);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).toHaveBeenCalledTimes(10);
  });

  it('advances twenty-five years per base game-year duration at 25x speed', () => {
    gameSpeedSignal.set(25);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).toHaveBeenCalledTimes(25);
  });

  it('pause stops scheduled year advancement and marks state paused', () => {
    const service = setup();

    service.start();
    vi.advanceTimersByTime(400);
    service.pause();
    vi.advanceTimersByTime(2000);

    expect(mockGameState.setPaused).toHaveBeenCalledWith(true);
    expect(isPausedSignal()).toBe(true);
    expect(mockGameState.advanceYear).not.toHaveBeenCalled();
  });

  it('resume restarts from the saved remaining tick time', () => {
    const service = setup();

    service.start();
    vi.advanceTimersByTime(400);
    service.pause();
    service.resume();
    vi.advanceTimersByTime(1599);
    expect(mockGameState.advanceYear).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(mockGameState.setPaused).toHaveBeenLastCalledWith(false);
    expect(mockGameState.advanceYear).toHaveBeenCalledTimes(1);
  });

  it('repeated resume calls do not create duplicate timers', () => {
    const service = setup();

    service.start();
    service.pause();
    service.resume();
    service.resume(); // second call is a no-op — 'manual' reason was already cleared
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).toHaveBeenCalledTimes(1);
  });

  it('does not advance on a tick while state remains paused', () => {
    const service = setup();
    isPausedSignal.set(true);

    service.start();
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).not.toHaveBeenCalled();
  });

  it('pauses while the browser tab is hidden and preserves the partial tick', () => {
    let isDocumentHidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => isDocumentHidden);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(400);
    isDocumentHidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(2000);

    expect(mockGameState.advanceYear).not.toHaveBeenCalled();

    isDocumentHidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(1599);
    expect(mockGameState.advanceYear).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(mockGameState.advanceYear).toHaveBeenCalledOnce();
  });
});
