import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameStateService } from '../../services/game-state.service';
import { DataService } from '../../services/data.service';
import { configureAnnualScenario, launchAnnualSupportArrival }
  from './colonization-annual-equivalence.fixtures';
import { preparedColonizationContracts } from '../../testing/colonization-test-data';
import { createTerminatorCityTestRecord } from '../../testing/colonization-state-test-fixtures';
import type { ResearchOutpostConstructionProject, ResearchOutpostRecord } from '@app/core/models';

interface AnnualOutcome {
  readonly year: number;
  readonly save: ReturnType<GameStateService['serialise']>;
  readonly resources: ReturnType<GameStateService['mercuryResources']>;
  readonly colonization: ReturnType<GameStateService['colonization']>;
  readonly cultureEventQueue: ReturnType<GameStateService['cultureEventQueue']>;
  readonly dysonPanelCount: ReturnType<GameStateService['dysonPanelCount']>;
  readonly dysonPanelsAwaitingLaunch: ReturnType<GameStateService['dysonPanelsAwaitingLaunch']>;
}

function runAnnualScenario(stepYears: boolean, hydrateAfterEachYear: boolean): AnnualOutcome {
  const { game, coordinator } = configureAnnualScenario();
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getColonizationContractDefinitions').mockReturnValue(preparedColonizationContracts);
  const routeId = preparedColonizationContracts.terminator?.definition.routeId;
  if (!routeId) throw new Error('Expected prepared Terminator route');
  const terminator = createTerminatorCityTestRecord({ id: 'annual-terminator',
    routeId,
    population: 500_000, progress: { naturalGrowth: 0.25, production: { food: 0, minerals: 0, components: 0 } } });
  const outpostSite = preparedColonizationContracts.outpostSites
    ?.find(catalog => catalog.planetId === 'mars')?.sites[0];
  if (!outpostSite) throw new Error('Expected prepared Mars outpost site');
  const establishedYear = game.gameYear();
  const outpost: ResearchOutpostRecord = {
    kind: 'outpost', id: 'annual-outpost', name: outpostSite.displayName, planetId: 'mars',
    siteId: outpostSite.definition.id, establishedYear, population: outpostSite.project.population,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    findings: outpostSite.findings.map(finding => ({
      id: finding.id, cultureEventId: finding.cultureEventId,
      dueYear: establishedYear + finding.yearsAfterCommissioning, completedYear: null,
    })),
  };
  const outpostProject: ResearchOutpostConstructionProject = {
    kind: 'outpost_construction', id: 'annual-outpost-project', outpostId: outpost.id,
    siteId: outpost.siteId, name: outpost.name, planetId: 'mars', startedYear: establishedYear,
    requiredComponentId: outpostSite.componentId, completedComponentIds: [outpostSite.componentId],
    completedYear: establishedYear,
  };
  const current = game.colonization();
  game.setColonizationState({ ...current,
    mars: { ...current.mars, researchOutposts: { [outpost.id]: outpost },
      researchOutpostProjects: { [outpostProject.id]: outpostProject } },
    venus: { ...current.venus, terminatorCities: { [terminator.id]: terminator } } });
  const targets = { commonOre: 1_250, rareMetals: 400, polarVolatiles: 150 };
  for (const [resource, target] of [
    ['commonOre', targets.commonOre], ['rareMetals', targets.rareMetals],
    ['polarVolatiles', targets.polarVolatiles],
  ] as const) {
    if (!game.setMercuryReplenishmentTarget(resource, target)) {
      throw new Error(`Could not set annual test replenishment target: ${resource}`);
    }
  }
  const settlementId = game.colonization().mars.capitalSettlementId;
  if (!settlementId) throw new Error('Expected annual colony capital');
  launchAnnualSupportArrival(game, settlementId);

  for (let count = 0; count < 3; count += 1) {
    game.advanceYear();
    if (stepYears) TestBed.tick();
    if (stepYears && hydrateAfterEachYear) {
      const save = game.serialise();
      game.reset();
      game.hydrate(save);
      TestBed.tick();
      coordinator.synchronize();
    }
  }
  if (!stepYears) TestBed.tick();
  const city = settlementId ? game.colonization().mars.settlements[settlementId] : undefined;
  if (!city) throw new Error('Expected annual colony settlement');
  const save = game.serialise();
  // Save timestamps are metadata, not annual simulation output.
  return structuredClone({ year: game.gameYear(), resources: game.mercuryResources(),
    save: { ...save, saveTimestamp: 0 },
    colonization: game.colonization(), cultureEventQueue: game.cultureEventQueue(),
    dysonPanelCount: game.dysonPanelCount(),
    dysonPanelsAwaitingLaunch: game.dysonPanelsAwaitingLaunch() });
}

describe('funded colonization annual catch-up equivalence', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('matches annual imports, reserves and population across stepped hydrated and coalesced years', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const stepped = runAnnualScenario(true, true);
    const caughtUp = runAnnualScenario(false, false);

    expect(caughtUp).toEqual(stepped);
    const steppedSettlement = Object.values(stepped.colonization.mars.settlements)[0];
    if (steppedSettlement?.kind !== 'ordinary') throw new Error('Expected an ordinary settlement');
    expect(steppedSettlement.population).toBeGreaterThan(10_000_000);
    const steppedOutpost = stepped.colonization.mars.researchOutposts['annual-outpost'];
    const caughtUpOutpost = caughtUp.colonization.mars.researchOutposts['annual-outpost'];
    if (!steppedOutpost || !caughtUpOutpost) throw new Error('Expected the annual outpost in both runs');
    expect(steppedOutpost).toEqual(caughtUpOutpost);
    expect(steppedOutpost.findings.every(finding => finding.completedYear === null)).toBe(true);
    expect(stepped.save.planets['mars']?.population)
      .toBe(steppedSettlement.population + steppedOutpost.population);
    expect(stepped.save.planets['venus']?.population).toBe(
      Object.values(stepped.colonization.venus.settlements)
        .reduce((total, settlement) => total + settlement.population, 0)
        + Object.values(stepped.colonization.venus.terminatorCities)
          .reduce((total, city) => total + city.population, 0));
    expect(steppedSettlement.secondaryFocus?.activationPrimaryPopulation).toBe(10_000_000);
    expect(steppedSettlement.secondaryFocus?.assignedPopulation).toBeGreaterThan(0);
    const steppedCloud = stepped.colonization.venus.settlements['annual-cloud'];
    const caughtUpCloud = caughtUp.colonization.venus.settlements['annual-cloud'];
    if (steppedCloud?.kind !== 'cloud' || caughtUpCloud?.kind !== 'cloud') {
      throw new Error('Expected the cloud settlement in both annual runs');
    }
    expect(steppedCloud).toEqual(caughtUpCloud);
    expect(steppedCloud.population).toBeLessThanOrEqual(973_750);
    expect(steppedCloud.progress.naturalGrowth).toBeGreaterThanOrEqual(0);
    expect(steppedCloud.progress.naturalGrowth).toBeLessThan(1);
    const steppedTerminator = stepped.colonization.venus.terminatorCities['annual-terminator'];
    const caughtUpTerminator = caughtUp.colonization.venus.terminatorCities['annual-terminator'];
    expect(steppedTerminator).toEqual(caughtUpTerminator);
    expect(steppedTerminator?.population).toBeGreaterThan(500_000);
    expect(steppedTerminator?.population).toBeLessThanOrEqual(600_000);
    expect(steppedTerminator?.progress.naturalGrowth).toBeGreaterThanOrEqual(0);
    expect(steppedTerminator?.progress.naturalGrowth).toBeLessThan(1);
    const template = TestBed.inject(DataService).getAllCultureEvents().find(event =>
      event.trigger.type === 'colonization_milestone' &&
      event.trigger.milestoneId === 'highly_developed' && event.trigger.planet === 'mars');
    if (!template) throw new Error('Missing Mars Highly Developed culture event');
    const occurrence = caughtUp.cultureEventQueue.filter(entry => entry.eventId === template.id);
    expect(occurrence).toHaveLength(1);
    expect(occurrence[0]?.queuedAtYear).toBe(caughtUp.year - 2);
    expect(stepped.save.mercuryReplenishmentTargets).toEqual({
      commonOre: 1_250, rareMetals: 400, polarVolatiles: 150,
    });
    expect(stepped.colonization.mars.fundedSupportCohorts).toContainEqual(expect.objectContaining({
      source: 'settler_arrival', arrivalYear: stepped.year - 2, residentCount: 10_000,
    }));
  });

  it('credits real Mercury income before imports and funds Dyson only above every target', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const { game } = configureAnnualScenario();
    const startingResources = game.mercuryResources();
    const production = game.mercuryResourceRates();

    game.advanceYear();
    TestBed.tick();

    const ledger = game.colonization().annualResourceLedger;
    if (!ledger) throw new Error('Expected processed-year resource actuals');
    const endingResources = game.mercuryResources();
    expect(production.commonOre).toBeGreaterThan(0);
    expect(ledger.miningProduction).toEqual(production);
    expect(ledger.colonyImports.commonOre + ledger.colonyImports.rareMetals
      + ledger.colonyImports.polarVolatiles).toBeGreaterThan(0);
    expect(ledger.dysonMaterials.commonOre).toBeGreaterThan(0);
    expect(ledger.dysonMaterials.rareMetals).toBeGreaterThan(0);
    expect(game.dysonPanelCount()).toBeGreaterThan(1_000);
    expect(endingResources.commonOre).toBe(startingResources.commonOre + production.commonOre
      - ledger.colonyImports.commonOre - ledger.dysonMaterials.commonOre);
    expect(endingResources.rareMetals).toBe(startingResources.rareMetals + production.rareMetals
      - ledger.colonyImports.rareMetals - ledger.dysonMaterials.rareMetals);
    expect(endingResources.polarVolatiles).toBe(startingResources.polarVolatiles
      + production.polarVolatiles - ledger.colonyImports.polarVolatiles
      - ledger.dysonMaterials.polarVolatiles);

    const targets = TestBed.inject(DataService).getColonizationContractDefinitions()
      .dysonFunding.replenishmentTargets;
    expect(endingResources.commonOre).toBeGreaterThanOrEqual(targets.commonOre);
    expect(endingResources.rareMetals).toBeGreaterThanOrEqual(targets.rareMetals);
    expect(endingResources.polarVolatiles).toBeGreaterThanOrEqual(targets.polarVolatiles);
  });

});
