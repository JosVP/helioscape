// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupDebugTiming } from './terraforming-debug-timing.spec-fixtures';

describe('TerraformingDebugTimingService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each([1, 4] as const)('completes after exactly one real second at %sx', (speed) => {
    const { state, choose } = setupDebugTiming(speed);
    choose();
    vi.advanceTimersByTime(999);
    TestBed.flushEffects();
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
    expect(state.terraforming()['mars'].currentPhaseId).toBe('mars_phase_2_nitrogen');
  });

  it('applies terminal physical conditions before advancing at the actual game year', () => {
    const { state, choose, phases } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(1000);
    const target = phases[0].conditionTargets.default;
    expect(state.planets()['mars'].temperatureCelsius).toBe(target.temperatureCelsius);
    expect(state.planets()['mars'].atmospherePressure).toBe(target.pressureAtm);
    expect(state.gameYear()).toBe(2033);
    expect(state.terraforming()['mars'].phaseStartYear).toBe(2033);
    expect(state.terraforming()['mars'].phaseStartConditions?.pressureAtm).toBe(target.pressureAtm);
  });

  it('suppresses year-based early completion for a one-year phase at 4x', () => {
    const { state, phases } = setupDebugTiming(4, 1, true);
    vi.advanceTimersByTime(500);
    TestBed.flushEffects();
    expect(state.gameYear()).toBe(2034);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(499);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
    expect(state.gameYear()).toBe(2035);
    expect(state.terraforming()['mars'].completedPhaseYears[phases[0].id]).toBe(state.gameYear());
  });

  it('keeps the original deadline across extra choices, state writes and speed changes', () => {
    const { state, loop, choose, replace } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(400);
    choose(1);
    replace({ ...state.terraforming()['mars'], waterLevelKm3: 50 });
    loop.setSpeed(4);
    TestBed.flushEffects();
    vi.advanceTimersByTime(599);
    TestBed.flushEffects();
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('excludes paused time from the one-second deadline', () => {
    const { state, choose, loop } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(350);
    loop.pause();
    vi.advanceTimersByTime(10000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    loop.resume();
    vi.advanceTimersByTime(649);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('does not arm a task for rejected choices', () => {
    const { state, facade } = setupDebugTiming();
    facade.applyChoice('mars', 'not-a-choice');
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
  });

  it('cancels the previous phase task when the phase is replaced', () => {
    const { state, choose, replace } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(400);
    replace({ ...state.terraforming()['mars'], currentPhaseId: 'mars_phase_2_nitrogen' });
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
  });

  it('rebases loaded same-phase state rather than keeping its previous deadline', () => {
    const { state, choose, replace } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(400);
    const saved = state.terraforming()['mars'];
    replace({ ...saved, completedPhaseIds: [...saved.completedPhaseIds],
      activeChoiceIds: [...saved.activeChoiceIds] });
    vi.advanceTimersByTime(999);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('cancels on reset and safely rearms after active state is restored', () => {
    const { state, choose } = setupDebugTiming();
    choose();
    const saved = state.terraforming()['mars'];
    vi.advanceTimersByTime(400);
    state._setTerraforming({});
    TestBed.flushEffects();
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    state._setTerraforming({ mars: { ...saved, completedPhaseIds: [] } });
    TestBed.flushEffects();
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('cancels on loop stop and rearms a fresh second when restarted', () => {
    const { state, choose, loop } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(400);
    loop.stop();
    TestBed.flushEffects();
    vi.advanceTimersByTime(2000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    loop.start();
    TestBed.flushEffects();
    vi.advanceTimersByTime(999);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('leaves normal year-driven completion intact when disabled', () => {
    const { state, choose, enabled, facade } = setupDebugTiming();
    enabled.set(false);
    TestBed.flushEffects();
    choose();
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    facade.processYear(2200);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('cancels a pending deadline when debug support is disabled', () => {
    const { state, choose, enabled } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(400);
    enabled.set(false);
    TestBed.flushEffects();
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
  });
});