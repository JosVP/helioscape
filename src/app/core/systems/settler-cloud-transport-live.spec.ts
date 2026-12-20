import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { ColonizationPlanetDefinition } from '@app/core/models';
import { DataService } from '../services/data.service';
import { GameStateService } from '../services/game-state.service';
import { venusColonization } from '../testing/colonization-test-data';
import { configureColonizationTest, seedSettlement, tuning }
  from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { advancePlanetColonization } from './colonization/colonization-simulation';
import { buildColonizationAnnualInput } from './colonization/colonization-annual-input';

const target = { kind: 'existing_settlement', planetId: 'venus', settlementId: 'cloud' } as const;
const definition = venusColonization as unknown as ColonizationPlanetDefinition;

function setup(population = 120_000): GameStateService {
  configureColonizationTest('venus');
  seedSettlement('venus', { id: 'cloud', population });
  return TestBed.inject(GameStateService);
}

describe('funded transport to existing cloud settlements', () => {
  it('reserves, pays once, and delivers paid passengers once across skipped years', () => {
    const game = setup();
    game.unlockTech('earth_fusion_drives');
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected cloud transport quote');
    const stock = game.mercuryResources();
    expect(game.reserveSettlerTransport('cloud-flight', target, 10_000, quote)).toBe(true);
    expect(game.mercuryResources()).toEqual(stock);
    expect(game.quoteSettlerTransport(target, 20_000)).not.toBeNull();
    expect(game.launchSettlerTransport('cloud-flight', game.gameYear(), 'fusion')).toBe(true);
    expect(game.launchSettlerTransport('cloud-flight', game.gameYear(), 'fusion')).toBe(false);
    const state = game.colonization();
    const result = advancePlanetColonization(state.venus, game.gameYear() + 10, definition,
      tuning, 'venus_phase_1_cooling', undefined, undefined, true, state.earthSettlerPool);
    expect(result.state.settlements['cloud'].population).toBe(130_000);
    expect(result.state.fundedSupportCohorts).toMatchObject([{
      settlementId: 'cloud', source: 'settler_arrival', residentCount: 10_000,
    }]);
    expect(result.state.earthSettlerTransits).toEqual([]);
    expect(result.events.filter(event => event.kind === 'settlers_arrived')).toHaveLength(1);
    const replay = advancePlanetColonization(result.state, game.gameYear() + 10, definition,
      tuning, 'venus_phase_1_cooling');
    expect(replay.state.settlements['cloud'].population).toBe(130_000);
    expect(replay.events.filter(event => event.kind === 'settlers_arrived')).toEqual([]);
  });

  it('reserves actual capacity, including edits, and retains an over-capacity flight', () => {
    const game = setup(953_750);
    const quote = game.quoteSettlerTransport(target, 20_000);
    if (!quote) throw new Error('Expected exact-capacity quote');
    expect(game.quoteSettlerTransport(target, 30_000)).toBeNull();
    expect(game.reserveSettlerTransport('capacity', target, 20_000, quote)).toBe(true);
    expect(game.quoteSettlerTransport(target, 20_000)).toEqual(quote);
    expect(game.quoteSettlerTransport(target, 30_000)).toBeNull();
    game.unlockTech('earth_fusion_drives');
    expect(game.launchSettlerTransport('capacity', game.gameYear(), 'fusion')).toBe(true);
    const state = game.colonization();
    expect(game.quoteSettlerTransport(target, 10_000)).toBeNull();
    const city = state.venus.settlements['cloud'];
    const altered = { ...state.venus, settlements: { ...state.venus.settlements,
      cloud: { ...city, population: 963_750 } } };
    const result = advancePlanetColonization(altered, game.gameYear() + 10, definition,
      tuning, 'venus_phase_1_cooling');
    expect(result.state.settlements['cloud'].population).toBe(963_750);
    expect(result.state.earthSettlerTransits).toHaveLength(1);
    expect(result.state.fundedSupportCohorts).toEqual([]);
  });

  it('does not accept passengers once a landing is committed', () => {
    const game = setup();
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus, venusTransitions: {
      cloud: { capabilityId: 'test', path: 'terrestrial', status: 'committed',
        destinationRegionId: 'venus_ishtar_highlands', destinationEnvironment: 'surface',
        committedYear: 2033, completionYear: 2040,
        completedYear: null, cost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 } },
    } } });
    expect(game.quoteSettlerTransport(target, 10_000)).toBeNull();
  });

  it('retains a paid flight if its cloud destination is lost before arrival', () => {
    const game = setup();
    game.unlockTech('earth_fusion_drives');
    const initial = game.colonization();
    game.setColonizationState({ ...initial, venus: { ...initial.venus,
      cloudSettlementOperatingStates: { cloud: 'lost' } } });
    expect(game.quoteSettlerTransport(target, 10_000)).toBeNull();
    game.setColonizationState(initial);
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected cloud transport quote');
    expect(game.reserveSettlerTransport('flight', target, 10_000, quote)).toBe(true);
    expect(game.launchSettlerTransport('flight', game.gameYear(), 'fusion')).toBe(true);
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus,
      cloudSettlementOperatingStates: { cloud: 'lost' } } });
    expect(game.quoteSettlerTransport(target, 10_000)).toBeNull();
    const result = advancePlanetColonization(game.colonization().venus, game.gameYear() + 10,
      definition, tuning, 'venus_phase_1_cooling');
    expect(result.state.settlements['cloud'].population).toBe(120_000);
    expect(result.state.earthSettlerTransits).toHaveLength(1);
    expect(result.state.fundedSupportCohorts).toEqual([]);
  });

  it('protects reserved beds from natural growth until a reservation is cancelled', () => {
    const game = setup(963_750);
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected cloud transport quote');
    expect(game.reserveSettlerTransport('beds', target, 10_000, quote)).toBe(true);
    const growth = () => buildColonizationAnnualInput(game.colonization(), game.gameYear() + 1,
      TestBed.inject(DataService), game.terraforming(), game.mercuryResources(),
      game.mercuryAvailableResources(), false)?.growthCandidates.find(candidate =>
      candidate.settlementId === 'cloud');
    expect(growth()).toMatchObject({ kind: 'cloud', incomingResidents: 10_000, wholeResidents: 0 });
    expect(game.cancelSettlerTransport('beds')).toBe(true);
    expect(growth()).toMatchObject({ kind: 'cloud', incomingResidents: 0,
      wholeResidents: expect.any(Number) });
    expect(growth()?.wholeResidents).toBeGreaterThan(0);
  });

  it('retains the reserved capacity and paid flight across reset and hydration', () => {
    const game = setup(963_750);
    game.unlockTech('earth_fusion_drives');
    const quote = game.quoteSettlerTransport(target, 10_000);
    if (!quote) throw new Error('Expected cloud transport quote');
    expect(game.reserveSettlerTransport('saved-cloud-flight', target, 10_000, quote)).toBe(true);
    const reserved = game.serialise();
    game.reset();
    game.hydrate(reserved);
    expect(game.colonization().earthSettlerPool.allocations).toEqual(
      reserved.colonization.earthSettlerPool.allocations);
    expect(game.quoteSettlerTransport(target, 20_000)).toBeNull();
    expect(game.launchSettlerTransport('saved-cloud-flight', game.gameYear(), 'fusion')).toBe(true);
    const flying = game.serialise();
    game.reset();
    game.hydrate(flying);
    expect(game.colonization().venus.earthSettlerTransits).toEqual(
      flying.colonization.venus.earthSettlerTransits);
    const state = game.colonization();
    const result = advancePlanetColonization(state.venus, game.gameYear() + 10, definition,
      tuning, 'venus_phase_1_cooling');
    expect(result.state.settlements['cloud'].population).toBe(973_750);
    expect(result.state.earthSettlerTransits).toEqual([]);
  });
});
