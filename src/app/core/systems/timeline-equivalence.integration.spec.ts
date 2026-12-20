import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { setupTimeline } from './timeline-reconciliation.spec-fixtures';
import { TerraformingService } from './terraforming.service';

beforeEach(() => {
  TestBed.resetTestingModule();
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});

function runTimeline(stepByStep: boolean) {
  const { state } = setupTimeline(false);
  TestBed.inject(TerraformingService);
  const year = state.gameYear();
  const phase = TestBed.inject(DataService).getTerraformingPlanet('mars').phases[0];
  if (!phase?.choices[0]) throw new Error('Missing authored Mars opening phase');
  state.unlockPlanet('mars', year);
  state.initPlanetTerraforming('mars', {
    ...state.terraforming()['mars'],
    currentPhaseId: phase.id,
    phaseStartYear: year,
    effectivePhaseDuration: 2,
    activeChoiceIds: [phase.choices[0].id],
  });

  for (let offset = 0; offset < 5; offset += 1) {
    state.advanceYear();
    if (stepByStep) TestBed.tick();
  }
  if (!stepByStep) TestBed.tick();

  return structuredClone({
    terraforming: state.terraforming()['mars'],
    bioPhases: state.bioPhases()['mars'],
    mercuryBuildings: state.mercuryBuildings(),
    mercuryBuildQueue: state.mercuryBuildQueue(),
    mercuryResources: state.mercuryResources(),
    dysonPanelCount: state.dysonPanelCount(),
    dysonPanelsAwaitingLaunch: state.dysonPanelsAwaitingLaunch(),
  });
}

describe('real annual chronology equivalence', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('matches one-year flushes when real phase boundaries are processed in a skipped-year catch-up', () => {
    vi.spyOn(Math, 'random').mockReturnValue(1);
    const stepped = runTimeline(true);
    TestBed.resetTestingModule();
    const caughtUp = runTimeline(false);

    expect(caughtUp).toEqual(stepped);
  });
});
