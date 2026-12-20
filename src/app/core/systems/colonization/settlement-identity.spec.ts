import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import {
  marsColonization as marsJson, preparedColonizationContracts, venusColonization as venusJson,
} from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, FoundingCommitment,
  PlanetColonizationState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import { advancePlanetColonization } from './colonization-simulation';
import { deriveSettlementSubtitle, deriveSettlementTags } from './colonization-identity';
import { advanceColonizationHistory } from './colonization-history';
import { validateSettlementName } from './settlement-name';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { validatePlanetIdentity } from '@app/core/models/colonization-identity.validation';

const tuning = sharedJson as unknown as ColonizationSharedData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('settlement identity', () => {
  it('builds regional subtitles from saved focuses and the active authored terrain', () => {
    const city = {
      kind: 'ordinary' as const, id: 'isidis', name: 'Isidis', planetId: 'mars' as const,
      regionId: 'mars_isidis', environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      foundedYear: 2040, population: 600_000, secondaryFocus: {
        focus: 'mining' as const, assignedPopulation: 200_000, activationPrimaryPopulation: 400_000,
        splitRemainder: 0 as const,
      }, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const subtitle = deriveSettlementSubtitle(city, mars, preparedColonizationContracts.focuses,
      'mars_phase_bio');
    const region = mars.regions.find((item) => item.id === city.regionId);
    const biome = region?.projections.find((item) => item.phaseId === 'mars_phase_bio')?.biome;
    if (!subtitle || !region || !biome) throw new Error('Expected authored Mars identity facts');
    expect(subtitle).toContain('Isidis');
    expect(subtitle).toContain('Agricultural Hub');
    expect(subtitle).toContain('Mining Facility');
    expect(subtitle).toContain(region.displayName);
    expect(subtitle).toContain(biome);
    expect(subtitle).toContain('2040');
    expect(deriveSettlementSubtitle(city, mars, preparedColonizationContracts.focuses,
      'missing-phase')).toBeNull();
  });

  it('keeps cloud subtitles independent from provisional site geography', () => {
    const city = settlement('cloud', 'cloud', 120_000, null, 2033);
    const subtitle = deriveSettlementSubtitle(city, venus, preparedColonizationContracts.focuses, null);
    if (!subtitle) throw new Error('Expected authored Venus cloud subtitle');
    expect(subtitle).toContain('Cloud');
    expect(subtitle).toContain('Agricultural Hub');
    expect(subtitle).toContain('2033');
    expect(subtitle).not.toContain('placeholder');
  });

  it('requires a cloud subtitle template for Venus identity data', () => {
    const errors: string[] = [];
    validatePlanetIdentity({ ...venus, identity: { ...venus.identity,
      subtitleTemplates: { ordinary: 'ordinary', ordinarySecondary: 'secondary' } } },
    new Set(venus.regions.map((region) => region.id)), errors);
    expect(errors).toContain('planet "venus" has invalid history templates or event references');
  });

  it('requires dynamic settlement facts in authored subtitle templates', () => {
    const errors: string[] = [];
    validatePlanetIdentity({ ...mars, identity: { ...mars.identity,
      subtitleTemplates: { ordinary: 'Static copy', ordinarySecondary: 'Static copy' } } },
    new Set(mars.regions.map((region) => region.id)), errors);
    expect(errors).toContain('planet "mars" has invalid history templates or event references');
  });

  it('normalizes safe player names and rejects duplicate, markup, and overlong names', () => {
    expect(validateSettlementName('  Cité   Aurore  ', tuning.identity)).toEqual({
      isValid: true, normalizedName: 'Cité Aurore', reason: null,
    });
    expect(validateSettlementName('Elysium', tuning.identity, ['elysium']).reason)
      .toContain('already used');
    expect(validateSettlementName('<img src=x>', tuning.identity).isValid).toBe(false);
    expect(validateSettlementName('x'.repeat(41), tuning.identity).isValid).toBe(false);
  });

  it('does not turn direct founding commitments into resident settlements', () => {
    const state = makePlanet('mars', {});
    const commitments = [founding('founding:b', 'b', 'Borealis'),
      founding('founding:a', 'a', 'Elysium')];
    const result = advancePlanetColonization({ ...state, commitments }, 2040, mars, tuning,
      'mars_phase_1_warming');
    expect(result.state.capitalSettlementId).toBeNull();
    expect(result.state.settlements).toEqual({});
  });

  it('keeps the historic capital after a cross-type city overtakes it', () => {
    const capital = settlement('capital', 'cloud', 500_000, null, 2033);
    const marine = settlement('marine', 'marine', 2_000_000, 'venus_aphrodite_basin', 2040);
    const planet = makePlanet('venus', { capital, marine }, 'capital');
    const previous = makePlanet('venus', { capital,
      marine: { ...marine, population: 400_000 } }, 'capital');
    const history = advanceColonizationHistory(previous, planet, 2100, venus, tuning,
      'venus_phase_bio');
    const capitalTags = deriveSettlementTags(capital, planet, venus, tuning, 'venus_phase_bio');
    const marineTags = deriveSettlementTags(marine, planet, venus, tuning, 'venus_phase_bio');
    expect(planet.capitalSettlementId).toBe('capital');
    expect(history.state.capitalSettlementId).toBe('capital');
    expect(history.state.historicalFacts.capitalOvertaking).toEqual({
      capitalSettlementId: 'capital', overtakingSettlementId: 'marine', year: 2100,
    });
    expect(capitalTags.map((tag) => tag.id)).toEqual([
      'planetary_capital', 'first_settlement', 'historic_capital', 'first_cloud_settlement',
      'atmospheric_pioneer', 'primary_agriculture_focus',
    ]);
    expect(marineTags.map((tag) => tag.id)).toEqual(expect.arrayContaining([
      'marine_city', 'largest_city', 'primary_agriculture_focus', 'region', 'biome',
    ]));
    if (marine.kind !== 'ordinary') throw new Error('Expected ordinary marine settlement');
    const marineRegion = venus.regions.find((region) => region.id === marine.regionId);
    const marineBiome = marineRegion?.projections.find(projection =>
      projection.phaseId === 'venus_phase_bio')?.biome;
    if (!marineRegion || !marineBiome) throw new Error('Missing authored Venus identity data');
    expect(marineTags).toEqual(expect.arrayContaining([
      { id: 'region', label: `Region: ${marineRegion.displayName}` },
      { id: 'biome', label: `Biome: ${marineBiome}` },
    ]));
  });

  it('derives regional culture tags in one authored precedence order', () => {
    const city = { kind: 'ordinary' as const, id: 'isidis', name: 'Isidis', planetId: 'mars' as const,
      regionId: 'mars_isidis', environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      foundedYear: 2040, population: 600_000, secondaryFocus: {
        focus: 'mining' as const, assignedPopulation: 200_000, activationPrimaryPopulation: 400_000,
        splitRemainder: 0 as const,
      },
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
    const planet = makePlanet('mars', { isidis: city });
    const first = deriveSettlementTags(city, planet, mars, tuning, 'mars_phase_bio', undefined, 'developed')
      .map((tag) => tag.id);
    expect(first).toEqual(deriveSettlementTags(city, planet, mars, tuning, 'mars_phase_bio', undefined, 'developed')
      .map((tag) => tag.id));
    expect(first).toEqual(expect.arrayContaining([
      'industrial_heartland', 'garden_city', 'coastal_metropolis',
      'primary_agriculture_focus', 'secondary_mining_focus',
    ]));
    const positions = first.filter((id) => tuning.identity.tags.some((tag) => tag.id === id))
      .map((id) => tuning.identity.tags.findIndex((tag) => tag.id === id));
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
    expect(first.slice(-2)).toEqual(['region', 'biome']);
  });
});

function makePlanet(planetId: 'mars' | 'venus', settlements: Record<string, RegionalOrCloudSettlementRecord>,
  capitalSettlementId: string | null = null):
  PlanetColonizationState {
  return { ...createColonizationPlanetTestState(planetId), isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: planetId === 'mars' ? ['surface'] : ['cloud'],
    settlements, capitalSettlementId, commitments: [], lastSimulatedYear: 2033,
    lastProjectionPhaseId: null, completedTransitionIds: [],
    cloudSettlementProjects: {}, historicalFacts: emptyHistory() };
}

function settlement(id: string, type: 'cloud' | 'marine' | 'surface', population: number,
  regionId: string | null, foundedYear: number): RegionalOrCloudSettlementRecord {
  const name = id[0].toUpperCase() + id.slice(1);
  const progress = { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } };
  return type === 'cloud'
    ? { kind: 'cloud', id, name, planetId: 'venus', siteId: 'venus-cloud-site-north',
      primaryFocus: 'agriculture', foundedYear, population, progress }
    : { kind: 'ordinary', id, name, planetId: 'venus',
      regionId: regionId ?? 'venus_aphrodite_basin',
      environment: type === 'marine' ? 'underwater' : 'surface',
      primaryFocus: 'agriculture', foundedYear, population, secondaryFocus: null, progress };
}

function founding(id: string, settlementId: string, name: string): FoundingCommitment {
  return { id, kind: 'founding', planetId: 'mars', settlementId, settlementName: name,
    regionId: settlementId === 'a' ? 'mars_elysium' : 'mars_borealis',
    environment: 'surface', primaryFocus: 'agriculture',
    settlersCommitted: 10_000, investmentPresetId: 'standard',
    mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    startedYear: 2033, completionYear: 2040 };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}
