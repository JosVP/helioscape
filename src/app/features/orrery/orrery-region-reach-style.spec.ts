import { describe, expect, it, vi } from 'vitest';
import type { ColonizationPlanetDefinition, PlanetColonizationState, PocGeographyMap,
  RegionalOrCloudSettlementRecord } from '@app/core/models';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { OrreryRegionReachStyle } from './orrery-region-reach-style';
import { getColonizationSuggestionViews } from './orrery-colonization-suggestions';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';

const geography: PocGeographyMap = {
  id: 'test', planetId: 'mars', purpose: 'poc', notice: 'Test', underwaterBiome: 'Test water',
  oceanTraitAlternatives: { purpose: 'poc', notice: 'Test', defaultSource: 'phase_projection', overrides: [] },
  oceanHeightBands: { a: 5, b: 5, c: 6, d: 6 },
  oceanGrowthPoints: marsMap.oceanGrowthPoints,
  regions: [
    { id: 'a', planetId: 'mars', neighborRegionIds: ['b'] },
    { id: 'b', planetId: 'mars', neighborRegionIds: ['a', 'c'] },
    { id: 'c', planetId: 'mars', neighborRegionIds: ['b', 'd'] },
    { id: 'd', planetId: 'mars', neighborRegionIds: ['c'] },
  ],
  boundaries: [],
};

describe('region reach presentation', () => {
  it('distinguishes nearby and unreachable regions without changing for population ticks', () => {
    const style = new OrreryRegionReachStyle(geography, ['a', 'b', 'c', 'd']);
    const state = stateWith(city());
    style.update(state);
    const data = style.texture.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('Expected byte texture');
    expect([data[4], data[8], data[12], data[16]]).toEqual([0, 2, 2, 1]);
    const version = style.texture.version;
    style.update(stateWith({ ...city(), population: 20_000 }));
    expect(style.texture.version).toBe(version);
    style.update(stateWith());
    expect([data[4], data[8], data[12], data[16]]).toEqual([0, 0, 0, 0]);
    const dispose = vi.spyOn(style.texture, 'dispose');
    style.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it('dims other targets while the first ordinary founding is pending', () => {
    const style = new OrreryRegionReachStyle(geography, ['a', 'b', 'c', 'd']);
    const state = { ...stateWith(), commitments: [{
      id: 'pending', kind: 'founding' as const, planetId: 'mars' as const,
      settlementId: 'new', settlementName: 'New', environment: 'surface' as const,
      primaryFocus: 'agriculture' as const,
      regionId: 'a', settlersCommitted: 10_000, investmentPresetId: 'standard' as const,
      mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      startedYear: 1, completionYear: 2,
    }] };
    style.update(state);
    const data = style.texture.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('Expected byte texture');
    expect(data[8]).toBe(1);
    style.dispose();
  });

  it('emphasizes authored suggestions only until dismissal or founding', () => {
    const map = { ...geography, recommendations: [{ mapId: 'test', planetId: 'mars' as const,
      regionId: 'b', reason: 'A provisional start', order: 1 }] };
    const style = new OrreryRegionReachStyle(map, ['a', 'b', 'c', 'd']);
    const data = style.texture.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('Expected byte texture');
    style.update(stateWith());
    expect(data[8]).toBe(3);
    style.update(stateWith(), true);
    expect(data[8]).toBe(0);
    style.update(stateWith(city()));
    expect(data[8]).toBe(2);
    style.dispose();
  });

  it('uses funded transport claims when dimming reach and hiding suggestions', () => {
    const map = { ...geography, recommendations: [{ mapId: 'test', planetId: 'mars' as const,
      regionId: 'b', reason: 'A provisional start', order: 1 }] };
    const style = new OrreryRegionReachStyle(map, ['a', 'b', 'c', 'd']);
    const claim = { id: 'transport:first', kind: 'ordinary_founding' as const,
      planetId: 'mars' as const, regionId: 'a' };
    const data = style.texture.image.data;
    if (!(data instanceof Uint8Array)) throw new Error('Expected byte texture');
    style.update(stateWith(), false, [claim]);
    expect([data[4], data[8], data[12], data[16]]).toEqual([1, 1, 1, 1]);
    style.update(stateWith());
    expect(data[8]).toBe(3);
    style.dispose();
  });

  it('projects authored suggestion IDs and hides badges on dismissal or first founding', () => {
    const definition = marsColonization as unknown as ColonizationPlanetDefinition;
    const map = parsePocGeographyMap(marsMap, definition);
    const project = () => ({ xPercent: 50, yPercent: 50, visible: true });
    const views = getColonizationSuggestionViews(map, definition, stateWith(), false,
      'mars_arcadia', project);
    expect(views.map(view => view.regionId)).toEqual(['mars_arcadia', 'mars_utopia']);
    expect(views[0]).toMatchObject({ kind: 'suggestion', selected: true });
    expect(views[0]?.ariaLabel).toContain(map.recommendations?.[0]?.reason);
    expect(getColonizationSuggestionViews(map, definition, stateWith(), true, null, project)).toEqual([]);
    expect(getColonizationSuggestionViews(map, definition, stateWith(city()), false, null, project)).toEqual([]);
    expect(getColonizationSuggestionViews(map, definition, stateWith(), false, null, project, true)).toEqual([]);
    expect(getColonizationSuggestionViews(map, definition,
      { ...stateWith(), unlockedSettlementTypes: ['cloud'] }, false, null, project)).toEqual([]);
  });
});

function stateWith(...settlements: RegionalOrCloudSettlementRecord[]): PlanetColonizationState {
  return {
    ...createColonizationPlanetTestState('mars'),
    planetId: 'mars', isUnlocked: true, unlockedByPolicyId: null,
    unlockedSettlementTypes: ['surface'], earthSettlerTransits: [],
    settlements: Object.fromEntries(settlements.map(item => [item.id, item])),
    commitments: [], lastSimulatedYear: 1,
    lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
    historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null },
  };
}

function city(): RegionalOrCloudSettlementRecord {
  return {
    kind: 'ordinary', id: 'resident-a', name: 'Resident', planetId: 'mars', regionId: 'a',
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 1, population: 10_000,
    secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  };
}
