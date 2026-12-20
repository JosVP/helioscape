import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { GameStateService } from '../services/game-state.service';
import { makeTerraformingState } from './terraforming.service.spec-helpers';

const target = { kind: 'ordinary_founding', planetId: 'venus', projectId: 'surface-project',
  settlementId: 'surface-city', settlementName: 'Surface City', regionId: 'venus_ishtar_highlands',
  environment: 'surface', primaryFocus: 'agriculture', investmentPresetId: 'basic' } as const;

describe('Venus surface founding transport prerequisite', () => {
  it('revalidates completed mirrors at quote and reservation without mutating state on rejection', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus,
      unlockedSettlementTypes: ['cloud', 'surface'] } });
    const base = { ...makeTerraformingState(), planetId: 'venus',
      currentPhaseId: 'venus_phase_3_wild', completedPhaseIds: ['venus_phase_3_wild'],
      venusOpeningDecision: 'wild' as const };
    game.initPlanetTerraforming('venus', { ...base,
      activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] });
    game.unlockTech('venus_cloud_settlement_descent');
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected quote with test-only unlocked surface capability');

    game.initPlanetTerraforming('venus', { ...base, actionDeliveries: [{
      actionId: 'venus_aa_daynight_mirrors', kind: 'option', orderedYear: 2033, arrivalYear: 2040,
    }] });
    const before = game.colonization();
    expect(game.quoteSettlerTransport(target, 10_000)).toBeNull();
    expect(game.reserveSettlerTransport('surface', target, 10_000, quote)).toBe(false);
    expect(game.colonization()).toBe(before);
  });
});
