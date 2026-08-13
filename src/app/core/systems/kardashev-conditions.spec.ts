import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createKardashevTestContext, makeKardashevPlanet,
} from './kardashev.service.spec-helpers';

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

  it('requires two planets at habitable phase', () => {
    const blocked = createKardashevTestContext({ planets: {
      mars: makeKardashevPlanet({ id: 'mars', terraformingPhase: 3 }),
      venus: makeKardashevPlanet({ id: 'venus', terraformingPhase: 2 }),
    } });
    expect(blocked.service['_checkCondition']('two_habitable_worlds')).toBe(false);
    TestBed.resetTestingModule();
    const ready = createKardashevTestContext({ planets: {
      mars: makeKardashevPlanet({ id: 'mars', terraformingPhase: 3 }),
      venus: makeKardashevPlanet({ id: 'venus', terraformingPhase: 4 }),
    } });
    expect(ready.service['_checkCondition']('two_habitable_worlds')).toBe(true);
  });

  it.each([[0, false], [99_999, false], [100_000, true]])(
    'evaluates self-sustaining colony at population %i', (population, expected) => {
      const context = createKardashevTestContext({ planets: {
        mars: makeKardashevPlanet({ population }),
      } });
      expect(context.service['_checkCondition']('first_self_sustaining_colony')).toBe(expected);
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
