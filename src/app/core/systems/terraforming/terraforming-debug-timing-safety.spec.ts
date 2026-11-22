// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupDebugTiming } from './terraforming-debug-timing.spec-fixtures';

describe('Terraforming debug timing manual and lifecycle safety', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(['bio_hook', 'opening_decision'])('does not auto-complete a %s phase', (type) => {
    const { state, phases, choose } = setupDebugTiming();
    phases[0].type = type;
    choose();
    vi.advanceTimersByTime(1000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
  });

  it('does not erase an unresolved manual event at the deadline', () => {
    const { state, choose, replace } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(400);
    replace({ ...state.terraforming()['mars'], pendingPhaseEvent: {
      eventId: 'manual-event', phaseId: 'mars_phase_1_warming',
      firedYear: 2033, deadlineYear: 2100, resolvedResponseId: null,
    } });
    vi.advanceTimersByTime(600);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    expect(state.terraforming()['mars'].pendingPhaseEvent?.resolvedResponseId).toBeNull();
    state.resolvePhaseEventNew('mars', 'manual-response');
    TestBed.flushEffects();
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('preserves the deadline when a manual event is resolved before it is due', () => {
    const { state, choose, replace } = setupDebugTiming();
    choose();
    vi.advanceTimersByTime(300);
    replace({ ...state.terraforming()['mars'], pendingPhaseEvent: {
      eventId: 'manual-event', phaseId: 'mars_phase_1_warming',
      firedYear: 2033, deadlineYear: 2100, resolvedResponseId: null,
    } });
    vi.advanceTimersByTime(300);
    state.resolvePhaseEventNew('mars', 'manual-response');
    TestBed.flushEffects();
    vi.advanceTimersByTime(399);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('does not let a stale pre-load callback complete newly loaded state before rearming', () => {
    const { state, choose, loop } = setupDebugTiming();
    const schedule = vi.spyOn(loop, 'scheduleRealTimeTask');
    choose();
    const staleCallback = schedule.mock.calls[0]?.[1];
    if (!staleCallback) throw new Error('Expected a scheduled debug phase');
    vi.advanceTimersByTime(900);
    const saved = state.terraforming()['mars'];
    state._setTerraforming({ mars: { ...saved, completedPhaseIds: [] } });
    // Invoke the stale callback before Angular can synchronize the loaded state.
    const clearTimer = vi.spyOn(globalThis, 'clearTimeout');
    staleCallback();
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    expect(clearTimer).toHaveBeenCalled();
    TestBed.flushEffects();
    clearTimer.mockRestore();
    staleCallback(); // Must not cancel the replacement phase task.
    expect(vi.getTimerCount()).toBe(2);
    vi.advanceTimersByTime(999);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
    loop.stop();
    TestBed.flushEffects();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancels the scheduled completion when the timing coordinator is destroyed', () => {
    const { state, choose } = setupDebugTiming();
    choose();
    TestBed.resetTestingModule();
    vi.advanceTimersByTime(2000);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});