import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TerraformingPhase } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { rollEuropaOceanCoverage } from './terraforming-europa';
import { TerraformingProgressionService } from './terraforming-progression.service';

describe('Europa impact tuning', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('samples both inclusive ocean-coverage endpoints', () => {
    const random = vi.spyOn(Math, 'random');
    random.mockReturnValue(0);
    expect(rollEuropaOceanCoverage({ min: 40, max: 45 })).toBe(40);
    random.mockReturnValue(0.999999);
    expect(rollEuropaOceanCoverage({ min: 40, max: 45 })).toBe(45);
    expect(() => rollEuropaOceanCoverage({ min: 46, max: 45 })).toThrow(RangeError);
  });

  it.each([['europa', 20], ['callisto', 35], ['ganymede', 50]] as const)(
    'extends the %s impact cooling phase by %i years', (source, extension) => {
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: { europaImpactMission: () => ({ moonId: source }) } },
      { provide: DataService, useValue: { getTerraformingPlanet: () => ({
        openingDecision: { choices: [{ europaImpactConfig: { moonId: source, coolingExtensionYears: extension } }] },
      }) } },
    ] });
    const service = TestBed.inject(TerraformingProgressionService);
    const phase: TerraformingPhase = {
      id: 'venus_phase_1_cooling', name: 'Cooling', order: 1, planetId: 'venus',
      type: 'standard', requiresChoice: true, narratorDescription: 'Cooling.',
      baseDurationYears: { min: 100, max: 100 }, choices: [], boosts: [],
      prerequisitePhaseIds: [], completionCriteria: { type: 'progress_fraction', threshold: 1 },
      events: [], visualTargets: {}, conditionTargets: {},
    };
    expect(service.computeEffectiveDuration(phase, makeTerraformingState({
      planetId: 'venus', venusOpeningDecision: 'wild',
    }))).toBe(100);
    expect(service.computeEffectiveDuration(phase, makeTerraformingState({
      planetId: 'venus', venusOpeningDecision: 'europa_impact',
    }))).toBe(100 + extension);
  });
});
