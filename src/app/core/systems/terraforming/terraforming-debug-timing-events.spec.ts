// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { globalCultureEventRequest } from '@app/core/models';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupDebugTimingEvents } from './terraforming-debug-timing-events.spec-fixtures';

describe('Terraforming debug deadlines with real phase events', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('dispatches the authored Venus buoyancy crisis before the first 1x year tick', () => {
    const { state, mandatory, phase, roll, dispatch, resolve } = setupDebugTimingEvents();
    vi.advanceTimersByTime(999);
    expect(roll).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    TestBed.flushEffects();
    expect(state.gameYear()).toBe(2033);
    expect(roll).toHaveBeenCalledExactlyOnceWith('venus', 2033, 1);
    if (!mandatory.cultureEventId) throw new Error('Missing authored culture event');
    expect(dispatch).toHaveBeenCalledWith(globalCultureEventRequest(mandatory.cultureEventId));
    expect(state.terraforming()['venus'].pendingPhaseEvent).toMatchObject({
      eventId: mandatory.id, phaseId: phase.id, firedYear: 2033, resolvedResponseId: null,
    });
    expect(state.updatePlanetEnvironment).not.toHaveBeenCalled();
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    resolve();
    expect(state.setTerraformingStateFlag).toHaveBeenCalledWith(
      'venus', 'venus_cloud_settlement_buoyancy_decisions_open', true);
    expect(state.updatePlanetEnvironment).toHaveBeenCalled();
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledExactlyOnceWith('venus', phase.id, 2033);
    expect(roll).toHaveBeenCalledOnce();
  });

  it('surfaces multiple mandatory events one at a time after each manual response', () => {
    const { state, mandatory, phase, roll, resolve, timing } = setupDebugTimingEvents();
    const second = { ...structuredClone(mandatory), id: 'second-mandatory',
      applicableChoiceIds: [phase.choices[0].id], triggerWindowFraction: 1 };
    phase.events.unshift(second); // Definition order must not override trigger order.
    vi.advanceTimersByTime(1000);
    TestBed.flushEffects();
    expect(state.terraforming()['venus'].pendingPhaseEvent?.eventId).toBe(mandatory.id);
    timing.synchronize();
    expect(roll).toHaveBeenCalledOnce();
    resolve();
    expect(state.terraforming()['venus'].pendingPhaseEvent).toMatchObject({
      eventId: second.id, resolvedResponseId: null,
    });
    expect(roll).toHaveBeenCalledTimes(2);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    resolve();
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
    expect(roll).toHaveBeenCalledTimes(2);
    expect(state.terraforming()['venus'].firedPhaseEventIds).toEqual([mandatory.id, second.id]);
  });

  it('never rolls random or inapplicable mandatory events at terminal completion', () => {
    const { state, phase, mandatory, roll } = setupDebugTimingEvents();
    mandatory.applicableChoiceIds = ['unselected-choice'];
    phase.events.push({ ...structuredClone(mandatory), id: 'beyond-terminal',
      applicableChoiceIds: ['all'], triggerWindowFraction: 1.1 });
    vi.advanceTimersByTime(1000);
    TestBed.flushEffects();
    expect(roll).not.toHaveBeenCalled();
    expect(state.setPendingPhaseEvent).not.toHaveBeenCalled();
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('preserves an existing unresolved weighted event before dispatching mandatory events', () => {
    const { state, phase, mandatory, roll, resolve } = setupDebugTimingEvents();
    const weighted = phase.events.find((event) => event.triggerMode !== 'guaranteed');
    if (!weighted) throw new Error('Missing authored weighted event');
    state.setPendingPhaseEvent('venus', { eventId: weighted.id, phaseId: phase.id,
      firedYear: 2033, deadlineYear: 2100, resolvedResponseId: null });
    state.addFiredPhaseEventId('venus', weighted.id);
    TestBed.flushEffects();
    vi.advanceTimersByTime(1000);
    TestBed.flushEffects();
    expect(roll).not.toHaveBeenCalled();
    expect(state.terraforming()['venus'].pendingPhaseEvent?.eventId).toBe(weighted.id);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    resolve();
    expect(state.terraforming()['venus'].pendingPhaseEvent?.eventId).toBe(mandatory.id);
    expect(state.markTerraformingPhaseComplete).not.toHaveBeenCalled();
    resolve();
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });

  it('does not re-dispatch a guaranteed event that already fired and was resolved', () => {
    const { state, mandatory, roll } = setupDebugTimingEvents();
    state.addFiredPhaseEventId('venus', mandatory.id);
    TestBed.flushEffects();
    vi.advanceTimersByTime(1000);
    TestBed.flushEffects();
    expect(roll).not.toHaveBeenCalled();
    expect(state.markTerraformingPhaseComplete).toHaveBeenCalledOnce();
  });
});