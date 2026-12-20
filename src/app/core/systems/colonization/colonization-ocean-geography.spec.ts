import { describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import mars from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import venus from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import { venusColonization } from '../../testing/colonization-test-data';
import { parsePocGeographyMap } from '../../models/colonization-poc-geography.validation';
import type { ColonizationPlanetDefinition } from '../../models/colonization.model';
import {
  classifyOceanRegion, controlledOceanProgress, deriveOceanRegionGeography,
  getOceanGeographyInput, isOceanGrowthVisible, selectOceanArtTier,
} from './colonization-ocean-geography';
import { applyOceanGeography } from './colonization-projection';
import { buildHighlyDevelopedEconomyQuery } from './colonization-highly-developed';
import { buildColonizationAnnualInput } from './colonization-annual-input';
import { getCurrentColonizationProjection } from './colonization-service-lookups';
import { getSettlementProduction } from './colonization-production';
import { getColonizationAnnualGrowthCandidate } from './colonization-annual-growth-input';
import { GameStateService } from '../../services/game-state.service';
import { DataService } from '../../services/data.service';
import { createOrdinarySettlementTestRecord } from '../../testing/colonization-state-test-fixtures';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('ocean geography', () => {
  it('chooses the nearest authored tier, rounding ties down', () => {
    expect([40, 45, 46, 52, 55, 56, 65, 66, 75].map(selectOceanArtTier))
      .toEqual([40, 40, 50, 50, 50, 60, 60, 70, 70]);
    expect(() => selectOceanArtTier(NaN)).toThrow(RangeError);
  });

  it('classifies bands against the visible tier, not the unrounded coverage', () => {
    const tier = selectOceanArtTier(52);
    expect([4, 5, 6].map(height => classifyOceanRegion(height, tier, true)))
      .toEqual(['submerged', 'coastal', 'land']);
    expect(classifyOceanRegion(4, tier, false)).toBe('land');
  });

  it('includes existing water in gradual reveal without overshooting its saved cap', () => {
    const water = { capPercent: 50, initialCoveragePercent: 10,
      initialVolumeKm3: 20, targetVolumeKm3: 100 };
    expect(controlledOceanProgress(water, 20)).toBeCloseTo(0.2);
    expect(controlledOceanProgress(water, 70)).toBeCloseTo(0.6);
    expect(controlledOceanProgress(water, 150)).toBe(1);
  });

  it('uses the impact outcome for region conditions and the 50 percent tier for controlled water', () => {
    const map = parsePocGeographyMap(venus, venusColonization as unknown as ColonizationPlanetDefinition);
    const ocean = { map, terraforming: undefined, coveragePercent: 45, impactComplete: true };
    expect(deriveOceanRegionGeography(ocean, 'venus_aphrodite_basin'))
      .toMatchObject({ tier: 40, state: 'coastal', safeFromFutureFlooding: true });
    expect(deriveOceanRegionGeography({ ...ocean, coveragePercent: 70 }, 'venus_ishtar_highlands'))
      .toMatchObject({ tier: 70, state: 'submerged', safeFromFutureFlooding: false });
    expect(deriveOceanRegionGeography({ ...ocean, coveragePercent: 52, impactComplete: false },
      'venus_ishtar_highlands'))
      .toMatchObject({ tier: 50, state: 'coastal', safeFromFutureFlooding: true });
    expect(deriveOceanRegionGeography({ ...ocean, coveragePercent: 0, impactComplete: false },
      'venus_aphrodite_basin'))
      .toMatchObject({ state: 'land', localWaterPresent: false, safeFromFutureFlooding: false });
  });

  it('restores dry minerals before flooding and applies underwater mining restrictions afterward', () => {
    const definition = venusColonization as unknown as ColonizationPlanetDefinition;
    const map = parsePocGeographyMap(venus, definition);
    const region = definition.regions.find(item => item.id === 'venus_aphrodite_basin');
    const projection = region?.projections.find(item => item.phaseId === 'venus_phase_4_water');
    if (!region || !projection) throw new Error('Missing provisional Venus region projection');
    const context = { activeVariant: 'wild_venus' as const, activeChoiceIds: [] };
    const ocean = { map, terraforming: undefined, coveragePercent: 0, impactComplete: false };
    expect(applyOceanGeography(region, projection, context, ocean))
      .toMatchObject({ surfaceState: 'land', mineralsStars: 3 });
    expect(applyOceanGeography(region, projection, context, { ...ocean, coveragePercent: 52 }))
      .toMatchObject({ surfaceState: 'submerged', mineralsStars: 0 });
  });

  it('selects provisional phase-specific traits on land and coast, and inherits unspecified phases', () => {
    const definition = venusColonization as unknown as ColonizationPlanetDefinition;
    const map = parsePocGeographyMap(venus, definition);
    const region = definition.regions.find(item => item.id === 'venus_aphrodite_basin');
    const waterPhase = region?.projections.find(item =>
      item.phaseId === 'venus_phase_4_water' && item.pathVariant === 'wild_venus');
    const earlierPhase = region?.projections.find(item => item.phaseId === 'venus_phase_1_cooling');
    if (!region || !waterPhase || !earlierPhase) throw new Error('Missing Venus phase projections');
    const context = { activeVariant: 'wild_venus' as const, activeChoiceIds: [] };
    const ocean = { map, terraforming: undefined, coveragePercent: 0, impactComplete: false };
    expect(applyOceanGeography(region, waterPhase, context, ocean))
      .toMatchObject({ surfaceState: 'land', fertilityStars: 3, habitabilityStars: 3,
        oceanTraitSource: { purpose: 'poc', notice: map.oceanTraitAlternatives.notice } });
    expect(applyOceanGeography(region, waterPhase, context,
      { ...ocean, coveragePercent: 40, impactComplete: true }))
      .toMatchObject({ surfaceState: 'coastal', fertilityStars: 3, habitabilityStars: 3 });
    expect(applyOceanGeography(region, waterPhase, context, { ...ocean, coveragePercent: 50 }))
      .toMatchObject({ surfaceState: 'submerged', fertilityStars: 2, habitabilityStars: 3 });
    const earlier = applyOceanGeography(region, earlierPhase, context, { ...ocean, coveragePercent: 50 });
    expect(earlier).toMatchObject({ fertilityStars: earlierPhase.fertilityStars,
      habitabilityStars: earlierPhase.habitabilityStars });
  });

  it('uses the same current water geography in colony economy and milestone queries', () => {
    configureColonizationTest('venus');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const terraforming = game.terraforming()['venus'];
    game.initPlanetTerraforming('venus', { ...terraforming, currentPhaseId: 'venus_phase_4_water' });
    const city = createOrdinarySettlementTestRecord('venus', {
      id: 'basin-city', regionId: 'venus_aphrodite_basin', environment: 'surface',
    });
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus, settlements: { [city.id]: city } } });
    const query = () => buildHighlyDevelopedEconomyQuery(game.colonization(), 'venus', game.gameYear(),
      data, game.terraforming(), { planets: game.planets(), venusImpactComplete: false });
    game.updatePlanetEnvironment('venus', { waterCoveragePercent: 0 });
    expect(query()?.settlements[0]?.characteristics.effectiveMineralsStars).toBe(3);
    game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
    expect(query()?.settlements[0]?.characteristics.effectiveMineralsStars).toBe(0);
  });

  it('updates live traits, annual production and growth, and milestone inputs after water changes and reload', () => {
      configureColonizationTest('venus');
      const game = TestBed.inject(GameStateService);
      const data = TestBed.inject(DataService);
      const originalGetMap = data.getColonizationPocGeography.bind(data);
      const map = originalGetMap('venus');
      const testMap = { ...map, oceanTraitAlternatives: { ...map.oceanTraitAlternatives,
        overrides: map.oceanTraitAlternatives.overrides.map(entry => ({
          ...entry, dry: { fertilityStars: 5, habitabilityStars: 5 },
          submerged: { fertilityStars: 1, habitabilityStars: 1 },
        })) } };
      vi.spyOn(data, 'getColonizationPocGeography')
        .mockImplementation(id => id === 'venus' ? testMap : originalGetMap(id));
      game.initPlanetTerraforming('venus', { ...game.terraforming()['venus'],
        currentPhaseId: 'venus_phase_4_water' });
      const city = createOrdinarySettlementTestRecord('venus', {
        id: 'basin-city', regionId: 'venus_aphrodite_basin', environment: 'surface',
      });
      const state = game.colonization();
      game.setColonizationState({ ...state, venus: { ...state.venus, settlements: { [city.id]: city } } });
      const resources = { commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 };
      const read = () => {
        const terraforming = game.terraforming();
        const oceanWorld = { planets: game.planets(), venusImpactComplete: false };
        const ocean = getOceanGeographyInput(data, 'venus', terraforming['venus'], oceanWorld);
        const projection = getCurrentColonizationProjection(data, terraforming['venus'], 'venus', city.regionId, ocean);
        const milestone = buildHighlyDevelopedEconomyQuery(game.colonization(), 'venus', game.gameYear(),
          data, terraforming, oceanWorld);
        const annual = buildColonizationAnnualInput(game.colonization(), game.gameYear(), data, terraforming,
          resources, resources, false, oceanWorld);
        const traits = milestone?.settlements[0]?.characteristics;
        const regionSize = data.getColonizationMockRegionSize('venus', city.regionId);
        const currentCity = game.colonization().venus.settlements[city.id];
        const diagnostics = traits && regionSize && currentCity?.kind === 'ordinary'
          ? { output: getSettlementProduction({ settlement: currentCity, characteristics: traits, regionSize,
            economyTuning: data.getColonizationEconomyTuning(), populationTuning: data.getColonizationPopulationTuning() }),
          growth: getColonizationAnnualGrowthCandidate(currentCity, traits, regionSize,
            data.getColonizationPopulationTuning(), data.getColonizationNaturalGrowthTuning()) } : null;
        return { projection, milestone: milestone?.settlements[0]?.characteristics,
          production: annual?.query.planets.find(planet => planet.planetId === 'venus')?.annualProduction,
          growth: annual?.growthCandidates.find(candidate => candidate.settlementId === city.id), diagnostics };
      };
      game.updatePlanetEnvironment('venus', { waterCoveragePercent: 0 });
      const dry = read();
      expect(dry.projection).toMatchObject({ fertilityStars: 5, habitabilityStars: 5 });
      expect(dry.milestone).toMatchObject({ fertilityStars: 5, habitabilityStars: 5 });
      expect(dry.diagnostics?.output).toMatchObject({ status: 'ready' });
      expect(dry.diagnostics?.growth).not.toBeNull();
      expect(dry.production).toBeDefined();
      expect(dry.growth).toBeDefined();
      game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
      // Separate matching-site fixture, not a gameplay transition or forced relocation.
      const current = game.colonization();
      game.setColonizationState({ ...current, venus: { ...current.venus,
        settlements: { [city.id]: { ...city, environment: 'underwater' } } } });
      const submerged = read();
      expect(submerged.projection).toMatchObject({ fertilityStars: 1, habitabilityStars: 1 });
      expect(submerged.milestone).toMatchObject({ fertilityStars: 1, habitabilityStars: 1 });
      expect(submerged.production).not.toEqual(dry.production);
      expect(submerged.growth).not.toEqual(dry.growth);
      const save = game.serialise();
      game.hydrate(save);
      expect(read()).toEqual(submerged);
  });

  it.each([mars, venus])('covers seam and poles continuously by full progress on $planetId', map => {
    expect(map.oceanGrowthPoints).toHaveLength(10);
    for (const [longitude, latitude] of [[-180, 0], [180, 0], [0, 90], [0, -90]]) {
      expect(isOceanGrowthVisible(longitude, latitude, 0, map.oceanGrowthPoints)).toBe(false);
      expect(isOceanGrowthVisible(longitude, latitude, 1, map.oceanGrowthPoints)).toBe(true);
    }
    for (const progress of [0.1, 0.3, 0.7, 1]) {
      expect(isOceanGrowthVisible(-180, 20, progress, map.oceanGrowthPoints))
        .toBe(isOceanGrowthVisible(180, 20, progress, map.oceanGrowthPoints));
    }
  });
});
