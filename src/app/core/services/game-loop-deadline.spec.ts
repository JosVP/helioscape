// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { GameSpeed } from '@app/core/models';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from './game-loop.service';
import { GameStateService } from './game-state.service';

describe('GameLoopService scheduled tick deadlines', () => {
  const speed = signal<GameSpeed>(1);
  const year = signal(2033);
  const revision = signal(0);
  const originYear = signal(2033);
  const paused = signal(false);
  const monthProgress = signal(0);
  const pendingMonths = signal(0);
  const monthOfYear = signal(0);
  const advanceYear = vi.fn(() => year.update((value) => value + 1));
  const advanceMonth = vi.fn(() => {
    if (pendingMonths() <= 0) return;
    pendingMonths.update((pending) => pending - 1);
    if (monthOfYear() === 11) {
      monthOfYear.set(0);
      advanceYear();
    } else monthOfYear.update((month) => month + 1);
  });
  let loop: GameLoopService;

  beforeEach(() => {
    vi.useFakeTimers();
    speed.set(1);
    paused.set(false);
    advanceYear.mockClear();
    advanceMonth.mockClear();
    monthProgress.set(0);
    pendingMonths.set(0);
    monthOfYear.set(0);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    TestBed.configureTestingModule({ providers: [{
      provide: GameStateService,
      useValue: {
        gameSpeed: speed, gameYear: year.asReadonly(),
        timelineRevision: revision.asReadonly(), timelineOriginYear: originYear.asReadonly(),
        isPaused: paused, simulationMonthOfYear: monthOfYear.asReadonly(),
        simulationMonthProgress: monthProgress.asReadonly(),
        pendingSimulationMonths: pendingMonths.asReadonly(),
        recordSimulationClock: (progress: number, pending: number): void => {
          monthProgress.set(progress);
          pendingMonths.set(pending);
        },
        advanceSimulationMonth: advanceMonth,
        advanceYear,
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

  it('preserves fractional-month progress when speed changes while running', () => {
    vi.advanceTimersByTime(100);
    loop.setSpeed(4);
    TestBed.tick();
    vi.advanceTimersByTime(16);
    expect(advanceMonth).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(advanceMonth).toHaveBeenCalledOnce();
  });

  it('preserves fractional-month progress when slowed while paused', () => {
    loop.setSpeed(4);
    TestBed.tick();
    vi.advanceTimersByTime(20);
    loop.pause();
    loop.setSpeed(1);
    TestBed.tick();
    loop.resume();
    vi.advanceTimersByTime(86);
    expect(advanceMonth).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(advanceMonth).toHaveBeenCalledOnce();
  });

  it('preserves fractional-month progress when sped up while paused', () => {
    vi.advanceTimersByTime(100);
    loop.pause();
    loop.setSpeed(4);
    TestBed.tick();
    loop.resume();
    vi.advanceTimersByTime(16);
    expect(advanceMonth).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(advanceMonth).toHaveBeenCalledOnce();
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