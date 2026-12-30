import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import type {
  ResearchOutpostConstructionProject, ResearchOutpostPlanetId, ResearchOutpostRecord,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { isCurrentSerializedGameState } from '../save-schema';
import { colonization } from '../save-colonization-schema';
import { cultureQueue } from '../save-culture-schema';
import { hasValidColonizationAggregatePopulation } from '../../models/colonization-state-references.validation';
import { getResearchOutpostWorldState, updateResearchOutpostWorldState } from '../../models/colonization-outpost-world';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { buildResearchOutpostRoster } from '@app/features/research-hub/research-outpost-roster.presenter';
import { buildResearchArcPanelViews } from '@app/features/research-hub/research-arc-panel.presenter';
import { researchTestData } from '@app/core/testing/research-test-data';

describe('annual research outpost findings', () => {
  it.each(['mars', 'venus', 'jupiter', 'saturn', 'uranus', 'neptune', 'europa', 'enceladus'] as const)(
    'queues %s authored findings once at their due year across catch-up and hydration',
    planetId => runFindingScenario(planetId)
  );
});

function runFindingScenario(planetId: ResearchOutpostPlanetId): void {
  configureColonizationTest('mars');
  const game = TestBed.inject(GameStateService);
  const data = TestBed.inject(DataService);
  const catalogs = data.getColonizationContractDefinitions().outpostSites ?? [];
  const outpostEvents = catalogs.flatMap(catalog => catalog.cultureEvents ?? []);
  vi.spyOn(data, 'getCultureEvent').mockImplementation(eventId =>
    data.getAllCultureEvents().find(event => event.id === eventId)
      ?? outpostEvents.find(event => event.id === eventId));
  const catalog = catalogs.find(item => item.planetId === planetId);
  const site = catalog?.sites[0];
  if (!site) throw new Error(`Missing prepared ${planetId} outpost site`);
  const firstFinding = site.findings[0];
  if (!firstFinding) throw new Error(`Missing initial ${planetId} outpost finding`);

  const dueYear = game.gameYear() + 1;
  const establishedYear = dueYear - firstFinding.yearsAfterCommissioning;
  const project: ResearchOutpostConstructionProject = {
    kind: 'outpost_construction', id: 'annual-outpost-project', outpostId: 'annual-outpost',
    siteId: site.definition.id, name: site.displayName, planetId,
    startedYear: establishedYear - site.project.commissioning.durationYears,
    requiredComponentId: site.componentId, completedComponentIds: [site.componentId],
    completedYear: establishedYear,
  };
  const outpost: ResearchOutpostRecord = {
    kind: 'outpost', id: project.outpostId, name: project.name, planetId,
    population: 100, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    siteId: project.siteId, establishedYear,
    findings: site.findings.map(finding => ({
      id: finding.id, cultureEventId: finding.cultureEventId,
      dueYear: establishedYear + finding.yearsAfterCommissioning, completedYear: null,
    })),
  };
  const current = game.colonization();
  const world = getResearchOutpostWorldState(current, planetId);
  const validPool = { ...current, earthSettlerPool: { ...current.earthSettlerPool,
    firstUnlockYear: game.gameYear(), lastGrantYear: game.gameYear() } };
  game.setColonizationState(updateResearchOutpostWorldState(validPool, planetId, {
    ...world,
    researchOutposts: { [outpost.id]: outpost },
    researchOutpostProjects: { [project.id]: project },
  }));
  game.updateMercuryResources({ commonOre: 1_000_000, rareMetals: 1_000_000, polarVolatiles: 1_000_000 });
  const roster = () => buildResearchOutpostRoster(game.colonization(), data, game.gameYear());
  expect(roster()).toMatchObject([{ staff: 100, establishedYear, purpose: 'poc' }]);
  expect(roster()[0].findings[0]).toMatchObject({ dueYear, completedYear: null });
  expect(roster()[0].notice).toBe(catalog?.notice);
  expect(roster()[0].findings[0].dueYear - establishedYear).toBe(60);

  const catchUpYear = dueYear + 5;
  game.hydrate({ ...game.serialise(), gameYear: catchUpYear });
  commitAnnual(game, data, catchUpYear);
  const persistedOutpost = getResearchOutpostWorldState(game.colonization(), planetId)
    .researchOutposts[outpost.id];
  expect(persistedOutpost?.population).toBe(100);
  expect(persistedOutpost?.progress.naturalGrowth).toBe(0);
  const persistedFinding = persistedOutpost?.findings[0];
  expect(persistedFinding?.completedYear).toBe(dueYear);
  expect(roster()[0].findings[0].completedYear).toBe(dueYear);
  const occurrence = game.cultureEventQueue().find(entry =>
    entry.eventId === firstFinding.cultureEventId);
  expect(occurrence).toMatchObject({
    queuedAtYear: dueYear,
    context: { kind: 'settlement', settlementId: outpost.id, settlementName: outpost.name },
  });
  if (planetId === 'europa' || planetId === 'enceladus') {
    expect(game.arcLog()['hunt_for_life']).toEqual(expect.arrayContaining([
      expect.objectContaining({ findingId: `${planetId}_native_life`, year: dueYear }),
    ]));
    if (planetId === 'europa') expect(game.europaState().lifeConfirmed).toBe(true);
    const saved = JSON.parse(JSON.stringify(game.serialise()));
    expect(colonization(saved.colonization)).toBe(true);
    expect(cultureQueue(saved.cultureEventQueue)).toBe(true);
    expect(hasValidColonizationAggregatePopulation(saved.colonization, saved.planets)).toBe(true);
    expect(isCurrentSerializedGameState(saved)).toBe(true);
  }

  game.removeEventFromQueue(`research-outpost:${outpost.id}:${firstFinding.id}`);
  const saved = game.serialise();
  game.reset();
  game.hydrate(saved);
  commitAnnual(game, data, catchUpYear + 1);
  expect(game.cultureEventQueue().some(entry => entry.eventId === firstFinding.cultureEventId))
    .toBe(false);
  const lastYear = Math.max(...outpost.findings.map(finding => finding.dueYear));
  game.hydrate({ ...game.serialise(), gameYear: lastYear + 10 });
  commitAnnual(game, data, lastYear + 10);
  expect(roster()[0].findings.every(finding => finding.completedYear === finding.dueYear)).toBe(true);
  const universe = researchTestData.getResearchArc('understanding_the_universe');
  if (!universe) throw new Error('Missing ongoing universe roster');
  const view = buildResearchArcPanelViews({ arcs: [universe], completedTechs: [], arcLog: game.arcLog(),
    milestoneYears: new Map(), outposts: roster() })[0];
  expect(view).toMatchObject({ isOngoing: true, isComplete: false, progressPercent: 0 });
  expect(view.progressText).toContain('Operational');
  expect(view.progressText).toContain('Ongoing');
}

function commitAnnual(game: GameStateService, data: DataService, year: number): void {
  const input = buildColonizationAnnualInput(game.colonization(), year, data,
    game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
  if (!input) throw new Error('Expected annual colonization input');
  const result = settleColonizationAnnualEconomy(input.query);
  if (result.status !== 'ready') throw new Error('Expected annual colonization settlement');
  expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);
}
