// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSpeed } from '@app/core/models';
import { GameLoopService } from './game-loop.service';
import { GameStateService } from './game-state.service';

describe('GameLoopService real-time tasks', () => {
  const speed = signal<GameSpeed>(1);
  const paused = signal(false);
  let loop: GameLoopService;

  beforeEach(() => {
    vi.useFakeTimers();
    speed.set(1);
    paused.set(false);
    TestBed.configureTestingModule({ providers: [{
      provide: GameStateService,
      useValue: {
        gameSpeed: speed, isPaused: paused,
        setSpeed: (value: GameSpeed): void => speed.set(value),
        setPaused: (value: boolean): void => paused.set(value),
        advanceYear: vi.fn(),
      },
    }] });
    loop = TestBed.inject(GameLoopService);
    TestBed.tick();
    loop.start();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each([1, 4] as const)('fires after exactly 1000 real milliseconds at %sx', (value) => {
    loop.setSpeed(value);
    TestBed.tick();
    const callback = vi.fn();
    loop.scheduleRealTimeTask(1000, callback);
    vi.advanceTimersByTime(999);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('does not rebase tasks when speed changes midway', () => {
    const callback = vi.fn();
    loop.scheduleRealTimeTask(1000, callback);
    vi.advanceTimersByTime(400);
    loop.setSpeed(4);
    TestBed.tick();
    vi.advanceTimersByTime(599);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('retains remaining milliseconds across overlapping pause owners', () => {
    const callback = vi.fn();
    loop.scheduleRealTimeTask(1000, callback);
    vi.advanceTimersByTime(400);
    loop.pauseFor('manual');
    loop.pauseFor('event');
    vi.advanceTimersByTime(3000);
    loop.resumeFor('manual');
    vi.advanceTimersByTime(3000);
    expect(callback).not.toHaveBeenCalled();
    loop.resumeFor('event');
    vi.advanceTimersByTime(599);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('observes directly hydrated pause state', () => {
    const callback = vi.fn();
    loop.scheduleRealTimeTask(1000, callback);
    vi.advanceTimersByTime(300);
    paused.set(true);
    TestBed.tick();
    vi.advanceTimersByTime(5000);
    paused.set(false);
    TestBed.tick();
    vi.advanceTimersByTime(699);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('supports idempotent explicit cancellation', () => {
    const callback = vi.fn();
    const cancel = loop.scheduleRealTimeTask(1000, callback);
    cancel();
    cancel();
    vi.advanceTimersByTime(2000);
    expect(callback).not.toHaveBeenCalled();
  });

  it('cancels old tasks on stop and exposes a fresh run on restart', () => {
    const callback = vi.fn();
    const previousRun = loop.runId();
    loop.scheduleRealTimeTask(1000, callback);
    vi.advanceTimersByTime(300);
    loop.stop();
    expect(loop.runId()).toBeNull();
    loop.start();
    expect(loop.runId()).not.toBe(previousRun);
    vi.advanceTimersByTime(2000);
    expect(callback).not.toHaveBeenCalled();
  });

  it('cancels all timers on destroy', () => {
    const callback = vi.fn();
    loop.scheduleRealTimeTask(1000, callback);
    TestBed.resetTestingModule();
    vi.advanceTimersByTime(2000);
    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});