import { describe, expect, it } from 'vitest';
import type { CivilizationCondition, CivilizationProfileDefinition } from './colonization-milestone.model';
import {
  isCivilizationCondition, isCivilizationProfileDefinition, isColonizationMilestoneHistory,
  isNullableMilestoneAchievement,
} from './colonization-milestone.validation';

const conditions: readonly CivilizationCondition[] = [
  { kind: 'colonization_unlocked' },
  { kind: 'production_coverage', resource: 'food', minimumRatio: 1 },
  { kind: 'production_coverage', resource: 'minerals', minimumRatio: 1 },
  { kind: 'production_coverage', resource: 'components', minimumRatio: 1 },
  { kind: 'environment_diversity', environments: ['cloud', 'terminator', 'underwater'], minimumDistinct: 2 },
  { kind: 'ordinary_development', environment: 'underwater', minimumTier: 'developed' },
  { kind: 'non_cloud_development', environment: 'underwater', minimumTier: 'developed',
    terminatorMinimumPopulation: 600_000 },
];
const profile: CivilizationProfileDefinition = {
  id: 'venus_unspun', planetId: 'venus', populationTarget: 123, conditions,
};
const emptyHistory = {
  civilizationAchievement: null, terraformingCompletionAchievement: null, highlyDevelopedSettlementYears: {},
};

describe('independent civilization conditions and historical achievements', () => {
  it('accepts all authored condition discriminants and an independent positive population target', () => {
    for (const condition of conditions) expect(isCivilizationCondition(condition)).toBe(true);
    expect(isCivilizationProfileDefinition(profile)).toBe(true);
    expect(isCivilizationProfileDefinition({ ...profile, id: 'mars', planetId: 'mars', populationTarget: 456 })).toBe(true);
    expect(isCivilizationProfileDefinition({ ...profile, id: 'venus_spun', populationTarget: 789 })).toBe(true);
  });

  it('records nullable year/profile facts without current eligibility or milestone implication', () => {
    const achievement = { year: 50, profileId: 'venus_unspun' };
    expect(isNullableMilestoneAchievement(null)).toBe(true);
    expect(isNullableMilestoneAchievement(achievement)).toBe(true);
    expect(isColonizationMilestoneHistory({ civilizationAchievement: achievement,
      terraformingCompletionAchievement: null, highlyDevelopedSettlementYears: { settlement: 50 } })).toBe(true);
    expect(isColonizationMilestoneHistory({ civilizationAchievement: null,
      terraformingCompletionAchievement: achievement, highlyDevelopedSettlementYears: {} })).toBe(true);
    expect(isColonizationMilestoneHistory(emptyHistory)).toBe(true);
    expect(isColonizationMilestoneHistory({ civilizationAchievement: null })).toBe(false);
    expect(isColonizationMilestoneHistory({ ...emptyHistory, highlyDevelopedSettlementYears: { '': 50 } })).toBe(false);
    expect(isColonizationMilestoneHistory({ ...emptyHistory, highlyDevelopedSettlementYears: { settlement: -1 } })).toBe(false);
    expect(isNullableMilestoneAchievement({ ...achievement, isEligible: true })).toBe(false);
    expect(isNullableMilestoneAchievement({ ...achievement, profileId: 'venus' })).toBe(false);
    for (const year of [-1, NaN, Infinity]) expect(isNullableMilestoneAchievement({ ...achievement, year })).toBe(false);
  });

  it('rejects malformed targets, references, quantities and undeclared Terminator qualification', () => {
    for (const populationTarget of [-1, 0, 0.5, NaN, Infinity]) {
      expect(isCivilizationProfileDefinition({ ...profile, populationTarget })).toBe(false);
    }
    expect(isCivilizationProfileDefinition({ ...profile, planetId: 'mars' })).toBe(false);
    expect(isCivilizationProfileDefinition({ ...profile, conditions: [] })).toBe(false);
    expect(isCivilizationCondition({ kind: 'ordinary_development', environment: 'terminator', minimumTier: 'developed' })).toBe(false);
    expect(isCivilizationCondition({ kind: 'terminator_commissioned' })).toBe(false);
    for (const population of [0, -1, 0.5, NaN, Infinity]) {
      expect(isCivilizationCondition({ kind: 'non_cloud_development', environment: 'underwater',
        minimumTier: 'developed', terminatorMinimumPopulation: population })).toBe(false);
    }
    expect(isCivilizationCondition({ kind: 'production_coverage', resource: 'commonOre', minimumRatio: 1 })).toBe(false);
    for (const minimumRatio of [-1, 0, NaN, Infinity]) {
      expect(isCivilizationCondition({ kind: 'production_coverage', resource: 'food', minimumRatio })).toBe(false);
    }
    for (const minimumDistinct of [-1, 0, 1.5, 4, NaN, Infinity]) {
      expect(isCivilizationCondition({ ...conditions[4], minimumDistinct })).toBe(false);
    }
    expect(isCivilizationCondition({ ...conditions[4], environments: ['cloud', 'cloud'] })).toBe(false);
    expect(isCivilizationCondition({ ...conditions[4], environments: ['outpost', 'cloud'] })).toBe(false);
    expect(isCivilizationCondition({ ...conditions[4], environments: new Array(2) })).toBe(false);
    expect(isCivilizationProfileDefinition({ ...profile, conditions: new Array(2) })).toBe(false);
  });

  it('rejects malformed roots and never mutates authored conditions or achievement facts', () => {
    for (const value of [undefined, [], {}, 1, 'achievement']) {
      expect(isNullableMilestoneAchievement(value)).toBe(false);
      expect(isCivilizationCondition(value)).toBe(false);
      expect(isCivilizationProfileDefinition(value)).toBe(false);
    }
    const input = Object.freeze({ ...profile, conditions: Object.freeze(conditions) });
    const before = structuredClone(input);
    expect(isCivilizationProfileDefinition(input)).toBe(true);
    expect(input).toEqual(before);
  });
});