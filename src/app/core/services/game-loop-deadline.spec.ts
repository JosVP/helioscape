// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { GameSpeed } from '@app/core/models';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from './game-loop.service';
import { GameStateService } from './game-state.service';

describe('GameLoopService scheduled tick deadlines', () => {
  const speed = signal<GameSpeed>(1);
  const paused = signal(false);
  const advanceYear = vi.fn();
  let loop: GameLoopService;

  beforeEach(() => {
    vi.useFakeTimers();
    speed.set(1);
    paused.set(false);
    advanceYear.mockClear();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    TestBed.configureTestingModule({ providers: [{
      provide: GameStateService,
      useValue: {
        gameSpeed: speed, isPaused: paused, advanceYear,
        setSpeed: (value: GameSpeed): void => speed.set(value),
        setPaused: (value: boolean): void => paused.set(value),
      },
    }] });
    loop = TestBed.inject(GameLoopService);
    TestBed.tick();
    loop.start();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function expectTickAfter(delayMs: number, count: number = 1): void {
    vi.advanceTimersByTime(delayMs - 1);
    expect(advanceYear).toHaveBeenCalledTimes(count - 1);
    vi.advanceTimersByTime(1);
    expect(advanceYear).toHaveBeenCalledTimes(count);
  }

  it('subtracts each partial resume from the actual first-delay deadline', () => {
    for (let index = 0; index < 3; index += 1) {
      vi.advanceTimersByTime(500);
      loop.pause();
      vi.advanceTimersByTime(4000);
      loop.resume();
    }
    expectTickAfter(500);
    expectTickAfter(2000, 2);
    loop.pause();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('preserves remaining time through repeated overlapping named pause owners', () => {
    vi.advanceTimersByTime(500);
    loop.pauseFor('manual');
    loop.pauseFor('event');
    loop.pauseFor('event');
    vi.advanceTimersByTime(3000);
    loop.resumeFor('manual');
    loop.resumeFor('absent');
    expect(paused()).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(3000);
    loop.resumeFor('event');
    vi.advanceTimersByTime(500);
    loop.pauseFor('document-hidden');
    loop.pauseFor('event');
    loop.resumeFor('document-hidden');
    vi.advanceTimersByTime(3000);
    expect(advanceYear).not.toHaveBeenCalled();
    loop.resumeFor('event');
    loop.resumeFor('event');
    expect(vi.getTimerCount()).toBe(1);
    expectTickAfter(1000);
    expectTickAfter(2000, 2);
  });

  it('rebases a running partial resume to the new full speed cadence', () => {
    vi.advanceTimersByTime(500);
    loop.pause();
    loop.resume();
    vi.advanceTimersByTime(500);
    loop.setSpeed(4);
    TestBed.tick();
    vi.advanceTimersByTime(100);
    loop.pause();
    vi.advanceTimersByTime(3000);
    loop.resume();
    vi.advanceTimersByTime(100);
    loop.pause();
    loop.resume();
    expectTickAfter(300);
    expectTickAfter(500, 2);
  });

  it('keeps saved real milliseconds when slowed while paused', () => {
    loop.setSpeed(4);
    TestBed.tick();
    vi.advanceTimersByTime(100);
    loop.pause();
    loop.setSpeed(1);
    TestBed.tick();
    vi.advanceTimersByTime(3000);
    loop.resume();
    vi.advanceTimersByTime(100);
    loop.pause();
    loop.resume();
    expectTickAfter(300);
    expectTickAfter(2000, 2);
  });

  it('keeps the existing full-cadence cap when sped up while paused', () => {
    vi.advanceTimersByTime(500);
    loop.pause();
    loop.setSpeed(4);
    TestBed.tick();
    loop.resume();
    vi.advanceTimersByTime(100);
    loop.pause();
    loop.resume();
    expectTickAfter(400);
    expectTickAfter(500, 2);
  });

  it('tracks full interval deadlines after the shortened first tick', () => {
    vi.advanceTimersByTime(500);
    loop.pause();
    loop.resume();
    expectTickAfter(1500);
    vi.advanceTimersByTime(500);
    loop.pause();
    loop.resume();
    vi.advanceTimersByTime(500);
    loop.pause();
    loop.resume();
    expectTickAfter(1000, 2);
    expectTickAfter(2000, 3);
  });
});