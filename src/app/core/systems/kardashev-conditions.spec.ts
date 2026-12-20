import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ColonizationPlanetDefinition, ColonizationPlanetId, ColonizationState } from '@app/core/models';
import { createInitialColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import milestonesJson from '../../../../public/data/kardashev-milestones.json';
import {
  createKardashevTestContext, makeKardashevMilestone, makeKardashevPlanet,
} from './kardashev.service.spec-helpers';

const colonizationDefinitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
const firstEraConditions = [
  'first_era_civilization_achievement',
  'first_era_terraforming_complete',
  'dyson_50_percent',
];

function colonizationWithAchievements(civilizationPlanet: ColonizationPlanetId | null,
  terraformingPlanet: ColonizationPlanetId | null): ColonizationState {
  const initial = createInitialColonization(colonizationDefinitions, 2033);
  const marsHistory = { ...initial.mars.milestoneHistory,
    civilizationAchievement: civilizationPlanet === 'mars'
      ? { year: 2040, profileId: 'mars' as const } : null,
    terraformingCompletionAchievement: terraformingPlanet === 'mars'
      ? { year: 2041, profileId: 'mars' as const } : null };
  const venusHistory = { ...initial.venus.milestoneHistory,
    civilizationAchievement: civilizationPlanet === 'venus'
      ? { year: 2040, profileId: 'venus_spun' as const } : null,
    terraformingCompletionAchievement: terraformingPlanet === 'venus'
      ? { year: 2041, profileId: 'venus_spun' as const } : null };
  return {
    ...initial,
    mars: { ...initial.mars, milestoneHistory: marsHistory },
    venus: { ...initial.venus, milestoneHistory: venusHistory },
  };
}

describe('KardashevService conditions', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => TestBed.resetTestingModule());

  it('requires fusion ignition theory for deuterium fusion', () => {
    const blocked = createKardashevTestContext({
      completedTechs: ['earth_deuterium_extraction'],
    });
    expect(blocked.service['_checkCondition']('deuterium_fusion_online')).toBe(false);
    TestBed.resetTestingModule();
    const ready = createKardashevTestContext({
      completedTechs: ['earth_fusion_ignition_theory'],
    });
    expect(ready.service['_checkCondition']('deuterium_fusion_online')).toBe(true);
  });

  it.each([[14.9, false], [15, true], [50, true]])(
    'evaluates 15%% Dyson condition at %s', (coverage, expected) => {
      const context = createKardashevTestContext({ dysonCoveragePercent: coverage });
      expect(context.service['_checkCondition']('dyson_15_percent')).toBe(expected);
    });

  it.each([[99, false], [100, true]])('evaluates 100%% Dyson condition at %i',
    (coverage, expected) => {
      const context = createKardashevTestContext({ dysonCoveragePercent: coverage });
      expect(context.service['_checkCondition']('dyson_100_percent')).toBe(expected);
    });

  it('authors exactly the approved three First Era conditions', () => {
    const firstEra = milestonesJson.find(milestone => milestone.id === 'first_era_complete');
    expect(firstEra?.conditions).toEqual(firstEraConditions);
  });

  it('does not let prototype phase or population predicates satisfy First Era', () => {
    const context = createKardashevTestContext({
      dysonCoveragePercent: 50,
      planets: {
        mars: makeKardashevPlanet({ id: 'mars', terraformingPhase: 4, population: 100_000 }),
        venus: makeKardashevPlanet({ id: 'venus', terraformingPhase: 4, population: 100_000 }),
        earth: makeKardashevPlanet({ id: 'earth', terraformingPhase: 4, population: 1_000_000 }),
      },
    }, [makeKardashevMilestone({ id: 'first_era_complete', conditions: firstEraConditions })]);

    context.service.processYear(2033);

    expect(context.gameState.completeMilestone).not.toHaveBeenCalled();
  });

  it.each([
    ['same planet', 'mars', 'mars'],
    ['different planets', 'mars', 'venus'],
    ['reverse different planets', 'venus', 'mars'],
  ] as const)('accepts independent historical achievements on %s', (_label,
    civilizationPlanet, terraformingPlanet) => {
    const context = createKardashevTestContext({
      dysonCoveragePercent: 50,
      colonization: colonizationWithAchievements(civilizationPlanet, terraformingPlanet),
    }, [makeKardashevMilestone({ id: 'first_era_complete', conditions: firstEraConditions })]);

    context.service.processYear(2033);

    expect(context.gameState.completeMilestone).toHaveBeenCalledWith('first_era_complete');
  });

  it.each([
    [null, 'mars'],
    ['mars', null],
    [null, null],
  ] as const)('requires both independent achievements', (civilizationPlanet, terraformingPlanet) => {
    const context = createKardashevTestContext({
      dysonCoveragePercent: 50,
      colonization: colonizationWithAchievements(civilizationPlanet, terraformingPlanet),
    }, [makeKardashevMilestone({ id: 'first_era_complete', conditions: firstEraConditions })]);

    context.service.processYear(2033);

    expect(context.gameState.completeMilestone).not.toHaveBeenCalled();
  });

  it('requires at least 50 percent Dyson coverage after both achievements', () => {
    const context = createKardashevTestContext({
      dysonCoveragePercent: 49.99,
      colonization: colonizationWithAchievements('mars', 'venus'),
    }, [makeKardashevMilestone({ id: 'first_era_complete', conditions: firstEraConditions })]);

    context.service.processYear(2033);

    expect(context.gameState.completeMilestone).not.toHaveBeenCalled();
  });

  it('keeps First Era eligibility after current population and terraforming deficits', () => {
    const context = createKardashevTestContext({
      dysonCoveragePercent: 50,
      colonization: colonizationWithAchievements('mars', 'venus'),
      planets: {
        mars: makeKardashevPlanet({ id: 'mars', terraformingPhase: 0, population: 0 }),
        venus: makeKardashevPlanet({ id: 'venus', terraformingPhase: 0, population: 0 }),
      },
    }, [makeKardashevMilestone({ id: 'first_era_complete', conditions: firstEraConditions })]);

    context.service.processYear(2033);

    expect(context.gameState.completeMilestone).toHaveBeenCalledWith('first_era_complete');
  });

  it('keeps deferred seed ships false', () => {
    const context = createKardashevTestContext();
    expect(context.service['_checkCondition']('interstellar_seed_ship_launched')).toBe(false);
  });

  it('warns and returns false for unknown conditions', () => {
    const context = createKardashevTestContext();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(context.service['_checkCondition']('unknown_condition_xyz')).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('unknown_condition_xyz'));
  });
});
