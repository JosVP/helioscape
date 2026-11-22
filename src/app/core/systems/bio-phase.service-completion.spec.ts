import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { BioPhaseDef } from '@app/core/services/data.service';
import type { BioPhaseEvent, BioPhaseState } from '@app/core/models';
import type { BioPhaseTestContext } from './bio-phase.service.spec-setup';
import { setupBioPhaseTest } from './bio-phase.service.spec-setup';
import {
  makePhaseDef,
  makePhaseState,
  makePlanetBioState,
} from './bio-phase.service.spec-helpers';

describe('BioPhaseService _completePhase (via tick completion)', () => {
  let gameState: BioPhaseTestContext['gameState'];
  let eventBus: BioPhaseTestContext['eventBus'];

  beforeEach(() => TestBed.resetTestingModule());

  function setupCompletionScenario(defOverrides: Partial<BioPhaseDef> = {}): void {
    const def = makePhaseDef({ ...defOverrides });
    // progressYears = durationYears - 1 so that one tick completes it (no speedup with 1 action).
    const phase = makePhaseState({
      status: 'running',
      durationYears: 20,
      progressYears: 19,
      actionsTaken: ['seed_cyanobacteria'],
    });
    const bioPhases = { mars: makePlanetBioState([phase]) };
    ({ gameState, eventBus } = setupBioPhaseTest({ mars: [def] }, { bioPhases, gameYear: 2080 }));
  }

  it('updates status to complete and sets completedYear', () => {
    setupCompletionScenario();
    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    const completeCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
      (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'complete'
    );
    expect(completeCalls.length).toBe(1);
    // Construction observes 2080; the first elapsed tick completes the phase in 2081.
    expect((completeCalls[0][2] as Partial<BioPhaseState>).completedYear).toBe(2081);
  });

  it('calls unlockTech when spilloverTech is defined', () => {
    setupCompletionScenario({ spilloverTech: 'mars_early_biosphere' });
    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(gameState.unlockTech).toHaveBeenCalledWith('mars_early_biosphere');
  });

  it('does not call unlockTech when spilloverTech is undefined', () => {
    setupCompletionScenario({ spilloverTech: undefined });
    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(gameState.unlockTech).not.toHaveBeenCalled();
  });

  it('emits bioPhaseCompleted$ with correct payload', () => {
    const emitted: BioPhaseEvent[] = [];
    setupCompletionScenario({ id: 'mars-bio-1' });
    eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

    TestBed.flushEffects();
    gameState._advanceYear();
    TestBed.flushEffects();

    expect(emitted).toEqual([{ planetId: 'mars', phaseId: 'mars-bio-1' }]);
  });
});