import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { getResearchOutpostWorldState, updateResearchOutpostWorldState } from '../../models/colonization-outpost-world';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { resolveResearchOutpostFindings } from './colonization-outpost-findings.reducer';
import { getOutpostLifeFindings } from './outpost-life-findings';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { isCurrentSerializedGameState } from '../save-schema';

describe('Europa life discovery', () => {
  it.each([null, 'callisto', 'ganymede'] as const)(
    'records contaminated Europa discovery and confirmation after impact source %s', impactMoon => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    if (impactMoon) {
      const saved = game.serialise();
      const venus = saved.terraforming['venus'];
      if (!venus) throw new Error('Missing Venus terraforming state');
      game.hydrate({ ...saved,
        europaImpactMission: { moonId: impactMoon, status: 'destroyed', destinationPlanetId: 'venus',
          departureYear: game.gameYear() - 70, arrivalYear: game.gameYear() },
        europaState: { ...saved.europaState, impacted: true, impactYear: game.gameYear(),
          venusSolarDayResult: 4, venusOceanCoverageResult: 55 },
        terraforming: { ...saved.terraforming, venus: { ...venus, venusOpeningDecision: 'europa_impact' } },
      });
    }
    const catalog = data.getColonizationContractDefinitions().outpostSites
      ?.find(item => item.planetId === 'europa');
    const site = catalog?.sites[0];
    if (!site || !catalog) throw new Error('Missing Europa outpost');
    const events = [...data.getAllCultureEvents(), ...(catalog.cultureEvents ?? [])];
    vi.spyOn(data, 'getCultureEvent').mockImplementation(id => events.find(event => event.id === id));
    const startYear = game.gameYear();
    const establishedYear = startYear + 1 - site.findings[0].yearsAfterCommissioning;
    const outpost = {
      kind: 'outpost' as const, id: 'europa-lab', name: 'Europa Lab', planetId: 'europa' as const,
      population: 100, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      siteId: site.definition.id, establishedYear,
      findings: site.findings.map(finding => ({ id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: establishedYear + finding.yearsAfterCommissioning, completedYear: null })),
    };
    const project = {
      kind: 'outpost_construction' as const, id: 'europa-project', outpostId: outpost.id,
      siteId: outpost.siteId, name: outpost.name, planetId: 'europa' as const,
      startedYear: establishedYear - site.project.commissioning.durationYears,
      requiredComponentId: site.componentId, completedComponentIds: [site.componentId],
      completedYear: establishedYear,
    };
    const initial = game.colonization();
    const world = getResearchOutpostWorldState(initial, 'europa');
    game.setColonizationState(updateResearchOutpostWorldState({
      ...initial, earthSettlerPool: { ...initial.earthSettlerPool,
        firstUnlockYear: startYear, lastGrantYear: startYear },
    }, 'europa', { ...world, researchOutposts: { [outpost.id]: outpost },
      researchOutpostProjects: { [project.id]: project } }));
    expect(game.startControlledWater('mars', 50, 1000)).toBe(true);
    game.activateJovianExportNetwork('europa', 'mars', startYear, 40);
    game.advanceYear();
    settleYear(game, data, startYear + 1);
    const uncertain = game.cultureEventQueue().find(item => item.eventId === 'ce_europa_contamination_uncertain');
    if (!uncertain) throw new Error('Expected uncertain discovery');
    expect(game.arcLog()['hunt_for_life'] ?? []).toEqual([]);
    game.advanceYear();
    expect(game.completeCultureEvent(uncertain.occurrenceId)).toBe(true);
    const saved = JSON.parse(JSON.stringify(game.serialise()));
    expect(isCurrentSerializedGameState(saved)).toBe(true);
    game.reset();
    game.hydrate(saved);
    settleYear(game, data, startYear + 6);
    expect(game.cultureEventQueue().some(item => item.eventId === 'ce_europa_contamination_confirmed'))
      .toBe(false);
    settleYear(game, data, startYear + 7);
    expect(game.cultureEventQueue().filter(item => item.eventId === 'ce_europa_contamination_confirmed'))
      .toHaveLength(1);
    expect(game.arcLog()['hunt_for_life']).toEqual(expect.arrayContaining([
      expect.objectContaining({ findingId: 'europa_native_life', year: startYear + 7 }),
    ]));
    expect(game.europaState().lifeConfirmed).toBe(true);
    settleYear(game, data, startYear + 20);
    expect(game.cultureEventQueue().filter(item => item.eventId === 'ce_europa_contamination_confirmed'))
      .toHaveLength(1);
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(game.serialise())))).toBe(true);
  });

  it('uses the acknowledgement year for a persisted five-year contamination follow-up', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const site = data.getColonizationContractDefinitions().outpostSites
      ?.find(catalog => catalog.planetId === 'europa')?.sites[0];
    if (!site) throw new Error('Missing Europa outpost');
    const events = [
      ...data.getAllCultureEvents(),
      ...(data.getColonizationContractDefinitions().outpostSites ?? [])
        .flatMap(catalog => catalog.cultureEvents ?? []),
    ];
    vi.spyOn(data, 'getCultureEvent').mockImplementation(id => events.find(event => event.id === id));
    const state = game.colonization();
    const world = getResearchOutpostWorldState(state, 'europa');
    const year = game.gameYear();
    const outpost = {
      kind: 'outpost' as const, id: 'europa-lab', name: 'Europa Lab', planetId: 'europa' as const,
      population: 100, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      siteId: site.definition.id, establishedYear: year - 60,
      findings: site.findings.map(finding => ({ id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: year - 60 + finding.yearsAfterCommissioning, completedYear: null })),
    };
    const populated = updateResearchOutpostWorldState(state, 'europa', {
      ...world, researchOutposts: { [outpost.id]: outpost },
    });

    const detect = (harvest: number | null) => resolveResearchOutpostFindings({
      state: populated, year, data, queuedEvents: [], eventHistory: [], europaHarvestStartedYear: harvest,
    });
    expect(detect(null).entries[0]?.eventId).toBe('ce_europa_outpost_life');
    expect(detect(year + 1).entries[0]?.eventId).toBe('ce_europa_outpost_life');
    const result = detect(year - 1);
    const initial = result.entries[0];
    if (!initial) throw new Error('Expected uncertain discovery');
    expect(initial.eventId).toBe('ce_europa_contamination_uncertain');
    expect(getOutpostLifeFindings([initial], data)).toEqual([]);
    game.addToEventQueue(initial);
    game.recordEventHistory({ eventId: initial.eventId, occurrenceId: initial.occurrenceId,
      context: initial.context, year, resolved: false });
    game.advanceYear();
    game.advanceYear();
    expect(game.completeCultureEvent(initial.occurrenceId)).toBe(true);
    const saved = game.serialise();
    game.reset();
    game.hydrate(saved);
    const acknowledged = game.cultureEventHistory()[0];
    expect(acknowledged.year).toBe(year);
    expect(acknowledged.acknowledgedYear).toBe(year + 2);
    const followup = (currentYear: number) => resolveResearchOutpostFindings({
      state: result.state, year: currentYear, data, queuedEvents: game.cultureEventQueue(),
      eventHistory: game.cultureEventHistory(), europaHarvestStartedYear: year - 1,
    });
    expect(followup(year + 6).entries).toEqual([]);
    const confirmation = followup(year + 7).entries[0];
    expect(confirmation).toMatchObject({ eventId: 'ce_europa_contamination_confirmed', queuedAtYear: year + 7 });
    if (!confirmation) throw new Error('Expected confirmation');
    expect(getOutpostLifeFindings([confirmation], data)[0]?.findingId).toBe('europa_native_life');
    game.addToEventQueue(confirmation);
    expect(followup(year + 20).entries).toEqual([]);
  });
});

function settleYear(game: GameStateService, data: DataService, year: number): void {
  while (game.gameYear() < year) game.advanceYear();
  const input = buildColonizationAnnualInput(game.colonization(), year, data,
    game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
  if (!input) throw new Error('Expected annual colonization input');
  const result = settleColonizationAnnualEconomy(input.query);
  if (result.status !== 'ready') throw new Error('Expected annual colonization settlement');
  expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);
}
