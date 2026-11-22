import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { BioPhaseEvent, BioPhaseState } from '@app/core/models';
import type { BioPhaseTestContext } from './bio-phase.service.spec-setup';
import { setupBioPhaseTest } from './bio-phase.service.spec-setup';
import {
  makePhaseDef,
  makePhaseState,
  makePlanetBioState,
} from './bio-phase.service.spec-helpers';

describe('BioPhaseService _tickRunningPhases (via effect)', () => {
  let gameState: BioPhaseTestContext['gameState'];
  let eventBus: BioPhaseTestContext['eventBus'];

  function setup(...args: Parameters<typeof setupBioPhaseTest>): void {
    ({ gameState, eventBus } = setupBioPhaseTest(...args));
  }

  beforeEach(() => TestBed.resetTestingModule());

  it('increments progressYears by 1 per tick', () => {
    const def = makePhaseDef();
    const phase = makePhaseState({ status: 'running', durationYears: 20, actionsTaken: ['seed_cyanobacteria'] });
    const bioPhases = { mars: makePlanetBioState([phase]) };

    setup({ mars: [def] }, { bioPhases });
    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    const progressCall = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.find(
      (args: unknown[]) => (args[2] as Partial<BioPhaseState>).progressYears !== undefined
    );
    expect((progressCall?.[2] as Partial<BioPhaseState>).progressYears).toBe(1);
  });

  it('applies no speedup with 1 action (effectiveDuration = durationYears)', () => {
    // 1 action → speedup = 0 → effective = 20. Set progressYears to 19 so tick completes it.
    const def = makePhaseDef({ completeCeId: 'ce_mars_bio_1_complete' });
    const phase = makePhaseState({
      status: 'running',
      durationYears: 20,
      progressYears: 19,
      actionsTaken: ['seed_cyanobacteria'],
    });
    const bioPhases = { mars: makePlanetBioState([phase]) };

    const emitted: BioPhaseEvent[] = [];
    setup({ mars: [def] }, { bioPhases });
    eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(emitted.length).toBe(1);
  });

  it('applies 16% speedup with 3 actions (effectiveDuration = durationYears × 0.84)', () => {
    // 3 actions → speedup = (3-1)*0.08 = 0.16 → effective = 20 * 0.84 = 16.8
    // Set progressYears to 16 so tick (→17) crosses 16.8.
    const def = makePhaseDef();
    const phase = makePhaseState({
      status: 'running',
      durationYears: 20,
      progressYears: 16,
      actionsTaken: ['a1', 'a2', 'a3'],
    });
    const bioPhases = { mars: makePlanetBioState([phase]) };

    const emitted: BioPhaseEvent[] = [];
    setup({ mars: [def] }, { bioPhases });
    eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(emitted.length).toBe(1);
  });

  it('caps speedup at 40% regardless of action count', () => {
    // 8 actions → (8-1)*0.08 = 0.56 → capped to 0.40 → effective = 20 * 0.60 = 12
    // Set progressYears to 11 so tick (→12) crosses 12.
    const def = makePhaseDef();
    const phase = makePhaseState({
      status: 'running',
      durationYears: 20,
      progressYears: 11,
      actionsTaken: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'],
    });
    const bioPhases = { mars: makePlanetBioState([phase]) };

    const emitted: BioPhaseEvent[] = [];
    setup({ mars: [def] }, { bioPhases });
    eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(emitted.length).toBe(1);
  });

  it('does not complete a phase before effectiveDuration is reached', () => {
    const def = makePhaseDef();
    const phase = makePhaseState({
      status: 'running',
      durationYears: 20,
      progressYears: 0,
      actionsTaken: ['seed_cyanobacteria'],
    });
    const bioPhases = { mars: makePlanetBioState([phase]) };

    const emitted: BioPhaseEvent[] = [];
    setup({ mars: [def] }, { bioPhases });
    eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(emitted.length).toBe(0);
  });
});