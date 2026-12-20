import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { GameStateService } from '../game-state.service';
import { configureColonizationTest, mountColonizationPanel }
  from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import {
  createCloudSettlementTestRecord, createOrdinarySettlementTestRecord,
  createTerminatorCityTestRecord,
} from '@app/core/testing/colonization-state-test-fixtures';
import type { ResearchOutpostPlanetId, ResearchOutpostRecord } from '@app/core/models';
import { DataService } from '../data.service';
import { buildHighlyDevelopedEconomyQuery } from '../../systems/colonization/colonization-highly-developed';
import { evaluateColonizationMilestone } from '../../systems/colonization/colonization-milestone';
import { getPlanetEconomy } from '../../systems/colonization/colonization-economy-snapshot';

describe('colonization aggregate population', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('counts resident records only and excludes Earth allocation and in-flight population', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const current = game.colonization();
    const mars = {
      ...current.mars,
      settlements: {
        ordinary: createOrdinarySettlementTestRecord('mars', { id: 'ordinary', population: 10_000 }),
      },
      researchOutposts: {
        mars_outpost: outpost('mars'),
      },
    };
    const cloud = createCloudSettlementTestRecord({ id: 'cloud', population: 20_000 });
    const venus = {
      ...current.venus,
      settlements: { [cloud.id]: cloud },
      terminatorCities: {
        terminator: createTerminatorCityTestRecord({ id: 'terminator', population: 30_000 }),
      },
      researchOutposts: {
        venus_outpost: outpost('venus'),
      },
      earthSettlerTransits: [{
        id: 'flight', allocationId: 'allocation', target: {
          kind: 'existing_settlement' as const, planetId: 'venus' as const, settlementId: cloud.id,
        }, settlers: 700_000,
        paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        launchedYear: game.gameYear(), arrivalYear: game.gameYear() + 1,
        propulsionMode: 'chemical' as const,
      }],
    };
    const outerWorldResearchOutposts = {
      ...current.outerWorldResearchOutposts,
      jupiter: { ...current.outerWorldResearchOutposts.jupiter,
        researchOutposts: { jupiter_outpost: outpost('jupiter') } },
      saturn: { ...current.outerWorldResearchOutposts.saturn,
        researchOutposts: { saturn_outpost: outpost('saturn') } },
      uranus: { ...current.outerWorldResearchOutposts.uranus,
        researchOutposts: { uranus_outpost: outpost('uranus') } },
      neptune: { ...current.outerWorldResearchOutposts.neptune,
        researchOutposts: { neptune_outpost: outpost('neptune') } },
    };
    const pool = {
      ...current.earthSettlerPool,
      availableSettlers: 900_000,
      allocations: [{
        id: 'allocation', target: {
          kind: 'existing_settlement' as const, planetId: 'venus' as const, settlementId: cloud.id,
        }, settlers: 800_000,
        reservedCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        createdYear: game.gameYear(),
      }],
    };

    game.setColonizationState({ ...current, mars, venus, earthSettlerPool: pool, outerWorldResearchOutposts });

    expect(game.planets()['mars'].population).toBe(10_100);
    expect(game.planets()['venus'].population).toBe(50_100);
    expect(game.planets()['jupiter'].population).toBe(100);
    expect(game.planets()['saturn'].population).toBe(100);
    expect(game.planets()['uranus'].population).toBe(100);
    expect(game.planets()['neptune'].population).toBe(100);

    const data = TestBed.inject(DataService);
    const economy = buildHighlyDevelopedEconomyQuery(game.colonization(), 'venus', 2100, data, game.terraforming());
    if (!economy) throw new Error('Expected live Venus economy');
    const withOutpost = getPlanetEconomy(economy);
    const withoutOutpost = getPlanetEconomy({ ...economy, outposts: [] });
    expect(withOutpost.status).toBe('ready');
    expect(withOutpost).toEqual(withoutOutpost);
    const milestone = evaluateColonizationMilestone({ economy, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'unspun',
      terminators: [{ id: 'terminator', population: 30_000 }], achievement: null },
    data.getColonizationContractDefinitions().profiles);
    expect(milestone).toMatchObject({ status: 'evaluated', population: 50_100 });
    if (milestone.status !== 'evaluated') throw new Error('Expected live Venus milestone');
    expect(milestone.conditions.find(condition => condition.condition.kind === 'environment_diversity'))
      .toMatchObject({ status: 'met', current: 2 });

    const panel = mountColonizationPanel('venus');
    expect(panel.componentInstance.state.population()).toBe(50_100);
    game.setColonizationState({ ...game.colonization(), venus: { ...venus,
      terminatorCities: { terminator: { ...venus.terminatorCities.terminator, population: 35_000 } } } });
    expect(panel.componentInstance.state.population()).toBe(55_100);
  });
});

function outpost(planetId: ResearchOutpostPlanetId): ResearchOutpostRecord {
  return {
    kind: 'outpost', id: `${planetId}_outpost`, name: 'Research outpost', planetId,
    population: 100, siteId: `${planetId}_test_site`, establishedYear: 2033,
    findings: [
      { id: 'initial-finding', cultureEventId: 'initial-event', dueYear: 2093, completedYear: null },
      { id: 'follow-up', cultureEventId: 'follow-up-event', dueYear: 2123, completedYear: null },
    ],
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  };
}
