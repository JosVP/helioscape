import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResearchService } from '../research.service';
import { isTimedResearchNode } from '../../models/research-track.model';
import { DataService } from '../../services/data.service';
import { EventBusService } from '../../services/event-bus.service';
import { configureAnnualScenario } from './colonization-annual-equivalence.fixtures';
import { researchTestData } from '../../testing/research-test-data';

function runResearchScenario(id: string | null, stepped = true, hydrated = false) {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  const { game, coordinator } = configureAnnualScenario();
  game.setPaused(false);
  if (!game.commitMercuryOpeningMission(game.timelineRevision())) throw new Error('Could not launch test mission');
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getTechNode').mockImplementation(nodeId => {
    const node = researchTestData.getResearchNode(nodeId);
    return isTimedResearchNode(node) ? { ...node, rpCost: 0 } : undefined;
  });
  const requests = vi.spyOn(TestBed.inject(EventBusService).cultureEventRequested$, 'next');
  const startYear = game.gameYear();
  const colony = game.colonization();
  const capitalId = colony.mars.capitalSettlementId;
  const capital = capitalId ? colony.mars.settlements[capitalId] : null;
  if (capital?.kind !== 'ordinary' || !capitalId) throw new Error('Expected research test capital');
  game.setColonizationState({ ...colony, mars: { ...colony.mars,
    settlements: { [capitalId]: { ...capital, population: 100_001, secondaryFocus: null,
      primaryFocus: 'city', progress: { naturalGrowth: 0.25, production: { food: 0, minerals: 0, components: 0.35 } } } } } });
  const research = TestBed.inject(ResearchService);
  if (id) {
    const node = researchTestData.getResearchNode(id);
    if (!isTimedResearchNode(node)) throw new Error('Expected authored timed research');
    node.prerequisites.forEach(prerequisite => game.unlockTech(prerequisite));
    research.startTechTrack(id, node.planet);
    if (!game.activeResearch().some(track => track.trackId === id)) throw new Error('Could not start authored research');
    const save = game.serialise();
    game.hydrate({ ...save, activeResearch: save.activeResearch.map(track =>
      ({ ...track, elapsedBeforeStart: node.durationYears - 2 })) });
    coordinator.synchronize();
  }
  let firstYear = game.colonization();
  for (let index = 0; index < 3; index++) {
    game.advanceYear();
    if (stepped) {
      TestBed.tick();
      if (index === 0) firstYear = structuredClone(game.colonization());
      if (hydrated) {
        game.hydrate(game.serialise());
        coordinator.synchronize();
        TestBed.tick();
      }
    }
  }
  if (!stepped) TestBed.tick();
  const save = game.serialise();
  return { firstYear, startYear, capitalId, save: structuredClone({ ...save, saveTimestamp: 0 }),
    completed: game.completedResearchYears(), eventIds: requests.mock.calls.map(([request]) => request.eventId) };
}

describe('applied research at the real annual completion boundary', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); });

  it.each(['dense_living', 'molecular_fabrication'])('applies %s only from its completion year and survives catch-up', id => {
    const baseline = runResearchScenario(null);
    const stepped = runResearchScenario(id);
    const hydrated = runResearchScenario(id, true, true);
    const coalesced = runResearchScenario(id, false);
    expect(stepped.firstYear.mars).toEqual(baseline.firstYear.mars);
    expect(stepped.completed[id]).toBe(stepped.startYear + 2);
    expect(hydrated.save).toEqual(stepped.save);
    expect(coalesced.save).toEqual(stepped.save);
    const base = baseline.save.colonization.mars.settlements[baseline.capitalId];
    const boosted = stepped.save.colonization.mars.settlements[stepped.capitalId];
    if (!base || !boosted) throw new Error('Expected annual ordinary city');
    if (id === 'dense_living') {
      expect(boosted.population).toBeGreaterThan(base.population);
    } else {
      expect(stepped.save.colonization.annualResourceLedger?.colonyImportedTonnesByPlanet.mars.components)
        .toBeLessThan(baseline.save.colonization.annualResourceLedger?.colonyImportedTonnesByPlanet.mars.components ?? 0);
    }
    for (const value of Object.values(boosted.progress.production)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(boosted.progress.production.components).toBeGreaterThan(0);
    expect(stepped.save.colonization.venus.settlements['annual-cloud'])
      .toEqual(baseline.save.colonization.venus.settlements['annual-cloud']);
    if (id === 'dense_living') {
      expect(stepped.eventIds.filter(eventId => eventId === 'ce_dense_living')).toHaveLength(1);
      expect(hydrated.eventIds.filter(eventId => eventId === 'ce_dense_living')).toHaveLength(1);
      expect(coalesced.eventIds.filter(eventId => eventId === 'ce_dense_living')).toHaveLength(1);
    }
  });

  it.each(['atomic_sorting', 'circular_earth', 'food_synthesis'])('emits %s once across completion and hydration', id => {
    const hydrated = runResearchScenario(id, true, true);
    const coalesced = runResearchScenario(id, false);
    expect(hydrated.completed[id]).toBe(hydrated.startYear + 2);
    expect(coalesced.completed[id]).toBe(coalesced.startYear + 2);
    expect(hydrated.eventIds.filter(eventId => eventId === `ce_${id}`)).toHaveLength(1);
    expect(coalesced.eventIds.filter(eventId => eventId === `ce_${id}`)).toHaveLength(1);
  });
});
