// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from './game-loop.service';
import { GameStateService } from './game-state.service';
import { makeGameLoopStateMock } from './game-loop.spec-fixtures';

describe('GameLoopService', () => {
  let fixture: ReturnType<typeof makeGameLoopStateMock>;

  function setup(): GameLoopService {
    TestBed.configureTestingModule({
      providers: [
        GameLoopService,
        { provide: GameStateService, useValue: fixture.state },
      ],
    });
    return TestBed.inject(GameLoopService);
  }

  beforeEach(() => {
    TestBed.resetTestingModule();
    vi.useFakeTimers();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    fixture = makeGameLoopStateMock();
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

    expect(fixture.state.advanceYear).toHaveBeenCalledTimes(1);
  });

  it('advances four years per second at 4× speed', () => {
    fixture.speed.set(4);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(fixture.state.advanceYear).toHaveBeenCalledTimes(4);
  });

  it('advances ten years per base game-year duration at 10x speed', () => {
    fixture.speed.set(10);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(fixture.state.advanceYear).toHaveBeenCalledTimes(10);
  });

  it('advances twenty-five years per base game-year duration at 25x speed', () => {
    fixture.speed.set(25);
    const service = setup();

    service.start();
    vi.advanceTimersByTime(2000);

    expect(fixture.state.advanceYear).toHaveBeenCalledTimes(25);
  });

  it('pause stops scheduled year advancement and marks state paused', () => {
    const service = setup();

    service.start();
    vi.advanceTimersByTime(400);
    service.pause();
    vi.advanceTimersByTime(2000);

    expect(fixture.state.setPaused).toHaveBeenCalledWith(true);
    expect(fixture.paused()).toBe(true);
    expect(fixture.state.advanceYear).not.toHaveBeenCalled();
  });

  it('resume restarts from the saved remaining tick time', () => {
    const service = setup();

    service.start();
    vi.advanceTimersByTime(400);
    service.pause();
    service.resume();
    vi.advanceTimersByTime(1599);
    expect(fixture.state.advanceYear).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fixture.state.setPaused).toHaveBeenLastCalledWith(false);
    expect(fixture.state.advanceYear).toHaveBeenCalledTimes(1);
  });

  it('repeated resume calls do not create duplicate timers', () => {
    const service = setup();

    service.start();
    service.pause();
    service.resume();
    service.resume(); // second call is a no-op — 'manual' reason was already cleared
    vi.advanceTimersByTime(2000);

    expect(fixture.state.advanceYear).toHaveBeenCalledTimes(1);
  });

  it('does not advance on a tick while state remains paused', () => {
    const service = setup();
    fixture.paused.set(true);

    service.start();
    vi.advanceTimersByTime(2000);

    expect(fixture.state.advanceYear).not.toHaveBeenCalled();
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

    expect(fixture.state.advanceYear).not.toHaveBeenCalled();

    isDocumentHidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(1599);
    expect(fixture.state.advanceYear).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fixture.state.advanceYear).toHaveBeenCalledOnce();
  });
});
