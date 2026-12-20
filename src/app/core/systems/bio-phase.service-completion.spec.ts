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

describe('BioPhaseService annual completion', () => {
  let service: BioPhaseTestContext['service'];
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
    ({ service, gameState, eventBus } = setupBioPhaseTest({ mars: [def] }, { bioPhases, gameYear: 2080 }));
  }

  it('updates status to complete and sets completedYear', () => {
    setupCompletionScenario();
    service.processYear(2081);

    const completeCalls = (gameState.updateBioPhase as ReturnType<typeof vi.fn>).mock.calls.filter(
      (args: unknown[]) => (args[2] as Partial<BioPhaseState>).status === 'complete'
    );
    expect(completeCalls.length).toBe(1);
    // Construction observes 2080; the first elapsed tick completes the phase in 2081.
    expect((completeCalls[0][2] as Partial<BioPhaseState>).completedYear).toBe(2081);
  });

  it('records the actual completion year when several ticks are processed together', () => {
    setupCompletionScenario();
    for (const year of [2081, 2082, 2083]) service.processYear(year);

    expect(gameState.bioPhases()['mars'].phases[0].completedYear).toBe(2081);
    expect(gameState.bioPhases()['mars'].phases[0].progressYears).toBe(20);
  });

  it('calls unlockTech when spilloverTech is defined', () => {
    setupCompletionScenario({ spilloverTech: 'mars_early_biosphere' });
    service.processYear(2081);

    expect(gameState.unlockTech).toHaveBeenCalledWith('mars_early_biosphere');
  });

  it('does not call unlockTech when spilloverTech is undefined', () => {
    setupCompletionScenario({ spilloverTech: undefined });
    service.processYear(2081);

    expect(gameState.unlockTech).not.toHaveBeenCalled();
  });

  it('emits bioPhaseCompleted$ with correct payload', () => {
    const emitted: BioPhaseEvent[] = [];
    setupCompletionScenario({ id: 'mars-bio-1' });
    eventBus.bioPhaseCompleted$.subscribe((e) => emitted.push(e));

    service.processYear(2081);

    expect(emitted).toEqual([{ planetId: 'mars', phaseId: 'mars-bio-1' }]);
  });
});