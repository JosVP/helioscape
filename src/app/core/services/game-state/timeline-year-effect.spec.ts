import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { timelineYearEffect } from './timeline-year-effect';

afterEach(() => TestBed.resetTestingModule());

function setup() {
  const gameYear = signal(2033);
  const timelineRevision = signal(0);
  const timelineOriginYear = signal(2033);
  const process = vi.fn();
  const reconcile = vi.fn();
  const effect = TestBed.runInInjectionContext(() => timelineYearEffect(
    { gameYear, timelineRevision, timelineOriginYear }, process, reconcile));
  return { gameYear, timelineRevision, timelineOriginYear, process, reconcile, effect };
}

describe('timelineYearEffect', () => {
  it('reconciles initially without work; catches a tick before initial flush', () => {
    const { gameYear, process, reconcile } = setup();
    gameYear.set(2034);
    TestBed.tick();
    expect(process).toHaveBeenCalledExactlyOnceWith(2034);
    expect(reconcile).toHaveBeenCalledExactlyOnceWith(2034);
  });

  it('processes forward years once and ignores other state effects', () => {
    const { gameYear, process, reconcile } = setup();
    TestBed.tick();
    expect(process).not.toHaveBeenCalled();
    expect(reconcile).toHaveBeenCalledExactlyOnceWith(2033);
    gameYear.set(2036);
    TestBed.tick();
    expect(process.mock.calls).toEqual([[2034], [2035], [2036]]);
    TestBed.tick();
    expect(process).toHaveBeenCalledTimes(3);
  });

  it('rebases backward, same-year and forward loads without spending work', () => {
    const { gameYear, timelineRevision, timelineOriginYear, process, reconcile } = setup();
    TestBed.tick();
    for (const year of [2030, 2030, 2040]) {
      gameYear.set(year);
      timelineOriginYear.set(year);
      timelineRevision.update(value => value + 1);
      TestBed.tick();
      expect(process).not.toHaveBeenCalled();
      expect(reconcile).toHaveBeenLastCalledWith(year);
    }
    gameYear.set(2041);
    TestBed.tick();
    expect(process).toHaveBeenCalledExactlyOnceWith(2041);
  });

  it('disposes the watcher with its injection context', () => {
    const { gameYear, process } = setup();
    TestBed.tick();
    TestBed.resetTestingModule();
    gameYear.set(2034);
    expect(process).not.toHaveBeenCalled();
  });
});