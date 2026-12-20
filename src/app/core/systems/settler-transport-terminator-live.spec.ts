import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { ColonizationPlanetDefinition, ColonizationState } from '@app/core/models';
import { createTerminatorCityTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { GameStateService } from '../services/game-state.service';
import { configureColonizationTest, tuning } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { advanceEarthSettlerTransits } from './colonization/earth-settler-transit';
import { advancePlanetColonization } from './colonization/colonization-simulation';
import { getTerminatorAnnualGrowthCandidates } from './colonization/colonization-terminator-annual-growth';
import { venusColonization } from '@app/core/testing/colonization-test-data';

const target = { kind: 'existing_settlement', planetId: 'venus', settlementId: 'term-city' } as const;

describe('funded Terminator resident transport', () => {
  it('reserves paid Earth settlers against completed beds and applies them through annual simulation', () => {
    const { game, city, definition } = setup(580_000, 20_000);
    game.unlockTech('earth_fusion_drives');
    const quote = game.quoteSettlerTransport(target, 20_000);
    if (!quote) throw new Error('Expected paid Terminator bed quote');
    expect(quote).toEqual({ commonOre: 2, rareMetals: 0, polarVolatiles: 1 });
    const resources = game.mercuryResources();

    expect(game.reserveSettlerTransport('term-allocation', target, 20_000, quote)).toBe(true);
    expect(game.mercuryResources()).toEqual(resources);
    const state = game.colonization();
    const growth = getTerminatorAnnualGrowthCandidates(state, state.venus, preparedColonizationContracts);
    expect(growth).toHaveLength(1);
    expect(growth?.[0]).toMatchObject({ settlementId: city.id, wholeResidents: 0, incomingResidents: 20_000 });

    const year = game.gameYear();
    expect(game.launchSettlerTransport('term-allocation', year, 'fusion')).toBe(true);
    const launched = game.colonization();
    const flight = launched.venus.earthSettlerTransits[0];
    if (!flight) throw new Error('Expected paid Terminator flight');
    expect(flight.paidCost).toEqual(quote);
    const flightGrowth = getTerminatorAnnualGrowthCandidates(launched, launched.venus,
      preparedColonizationContracts);
    expect(flightGrowth?.[0]).toMatchObject({ wholeResidents: 0, incomingResidents: 20_000 });
    expect(game.mercuryResources()).toEqual({
      commonOre: resources.commonOre - quote.commonOre,
      rareMetals: resources.rareMetals - quote.rareMetals,
      polarVolatiles: resources.polarVolatiles - quote.polarVolatiles,
    });

    const arrival = advancePlanetColonization(launched.venus, flight.arrivalYear,
      venusColonization as unknown as ColonizationPlanetDefinition,
      tuning, null, undefined, undefined, false, launched.earthSettlerPool, definition);
    expect(arrival.state.terminatorCities[city.id]?.population).toBe(600_000);
    expect(arrival.state.earthSettlerTransits).toEqual([]);
    expect(arrival.state.fundedSupportCohorts).toEqual([]);
    expect(arrival.state.completedTransitionIds).toContain(`terminator-arrival:${flight.id}`);

    const replay = advanceEarthSettlerTransits({ ...arrival.state, earthSettlerTransits: [flight] },
      arrival.earthSettlerPool, flight.arrivalYear + 1, tuning, null, undefined, definition);
    expect(replay.state.terminatorCities[city.id]?.population).toBe(600_000);
    expect(replay.state.earthSettlerTransits).toEqual([]);
    expect(replay.arrivedSettlers).toBe(0);
  });

  it('retains a paid flight unchanged when its completed beds no longer fit', () => {
    const { game, city, definition } = setup(590_000, 0);
    const current = game.colonization();
    const flight = makeFlight('retained-flight', 20_000);
    const state = { ...current.venus, earthSettlerTransits: [flight] };

    const result = advanceEarthSettlerTransits(state, current.earthSettlerPool,
      flight.arrivalYear, tuning, null, undefined, definition);

    expect(result.state).toBe(state);
    expect(result.state.terminatorCities[city.id]?.population).toBe(590_000);
    expect(result.state.earthSettlerTransits).toEqual([flight]);
    expect(result.arrivedSettlers).toBe(0);
    expect(result.pool).toBe(current.earthSettlerPool);
  });

  it('rejects unpaid allocations and cities without a completed base project', () => {
    const { game } = setup(580_000, 20_000);
    const quote = game.quoteSettlerTransport(target, 20_000);
    if (!quote) throw new Error('Expected Terminator quote');
    const stock = game.mercuryResources();
    game.updateMercuryResources({ commonOre: -stock.commonOre, rareMetals: -stock.rareMetals,
      polarVolatiles: -stock.polarVolatiles });
    const before = game.colonization();

    expect(game.reserveSettlerTransport('unfunded-term', target, 20_000, quote)).toBe(false);
    expect(game.colonization()).toBe(before);
    expect(game.colonization().earthSettlerPool.availableSettlers).toBe(20_000);

    const project = before.venus.terminatorProjects['term-project'];
    if (!project) throw new Error('Expected base project');
    game.setColonizationState({ ...before, venus: { ...before.venus,
      terminatorProjects: { [project.id]: { ...project, completedComponentIds: [], completedYear: null } },
    } });
    expect(game.quoteSettlerTransport(target, 20_000)).toBeNull();
  });
});

function setup(population: number, availableSettlers: number) {
  configureColonizationTest('venus');
  const game = TestBed.inject(GameStateService);
  const definition = preparedColonizationContracts.terminator?.definition;
  if (!definition) throw new Error('Expected prepared Terminator definition');
  const year = game.gameYear();
  const city = createTerminatorCityTestRecord({ id: 'term-city', name: 'Terminus',
    routeId: definition.routeId, commissionedYear: year, population });
  const componentIds = definition.basePackages.map(item => item.componentId);
  const project = { kind: 'terminator_commission' as const, id: 'term-project', cityId: city.id,
    name: city.name, routeId: definition.routeId, startedYear: year,
    requiredComponentIds: componentIds, completedComponentIds: componentIds, completedYear: year };
  const current = game.colonization();
  const colonization: ColonizationState = { ...current,
    venus: { ...current.venus, isUnlocked: true, lastSimulatedYear: year,
      terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project } },
    earthSettlerPool: { availableSettlers, allocations: [],
      firstUnlockYear: year, lastGrantYear: year },
  };
  game.setColonizationState(colonization);
  return { game, city, definition };
}

function makeFlight(id: string, settlers: number) {
  return { id, allocationId: `allocation-${id}`, target, settlers,
    paidCost: { commonOre: 7, rareMetals: 3, polarVolatiles: 1 },
    launchedYear: 2033, arrivalYear: 2034, propulsionMode: 'chemical' as const };
}
