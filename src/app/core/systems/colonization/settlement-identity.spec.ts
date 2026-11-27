import { describe, expect, it } from 'vitest';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, FoundingCommitment,
  PlanetColonizationState, SettlementState,
} from '@app/core/models';
import { advancePlanetColonization } from './colonization-simulation';
import { deriveSettlementTags } from './colonization-identity';
import { advanceColonizationHistory } from './colonization-history';
import { validateSettlementName } from './settlement-name';

const tuning = sharedJson as unknown as ColonizationSharedData;
const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('settlement identity', () => {
  it('normalizes safe player names and rejects duplicate, markup, and overlong names', () => {
    expect(validateSettlementName('  Cité   Aurore  ', tuning.identity)).toEqual({
      isValid: true, normalizedName: 'Cité Aurore', reason: null,
    });
    expect(validateSettlementName('Elysium', tuning.identity, ['elysium']).reason)
      .toContain('already used');
    expect(validateSettlementName('<img src=x>', tuning.identity).isValid).toBe(false);
    expect(validateSettlementName('x'.repeat(41), tuning.identity).isValid).toBe(false);
  });

  it('makes only the first completed settlement capital with deterministic same-year order', () => {
    const state = makePlanet('mars', {});
    const commitments = [founding('founding:b', 'b', 'Borealis'),
      founding('founding:a', 'a', 'Elysium')];
    const result = advancePlanetColonization({ ...state, commitments }, 2040, mars, tuning,
      'mars_phase_1_warming');
    expect(result.state.settlements['a'].isCapital).toBe(true);
    expect(result.state.settlements['b'].isCapital).toBe(false);
    expect(Object.values(result.state.settlements).filter((item) => item.isCapital)).toHaveLength(1);
  });

  it('keeps the historic capital after a cross-type city overtakes it', () => {
    const capital = settlement('capital', 'cloud', 500_000, true, null, 2033);
    const marine = settlement('marine', 'marine', 2_000_000, false,
      'venus_aphrodite_basin', 2040);
    const terminator = settlement('terminator', 'terminator', 2_000_000, false, null, 2041);
    const planet = makePlanet('venus', { capital, marine, terminator });
    const previous = makePlanet('venus', { capital,
      marine: { ...marine, population: 400_000 }, terminator: { ...terminator, population: 300_000 } });
    const history = advanceColonizationHistory(previous, planet, 2100, venus, tuning,
      'venus_phase_bio');
    const capitalTags = deriveSettlementTags(capital, planet, venus, tuning, 'venus_phase_bio');
    const marineTags = deriveSettlementTags(marine, planet, venus, tuning, 'venus_phase_bio');
    expect(capital.isCapital).toBe(true);
    expect(history.state.settlements['capital'].isCapital).toBe(true);
    expect(history.state.historicalFacts.capitalOvertaking).toEqual({
      capitalSettlementId: 'capital', overtakingSettlementId: 'marine', year: 2040,
    });
    expect(capitalTags.map((tag) => tag.id)).toEqual([
      'planetary_capital', 'first_settlement', 'historic_capital', 'first_cloud_settlement',
      'atmospheric_pioneer',
    ]);
    expect(marineTags.map((tag) => tag.id)).toEqual([
      'marine_city', 'largest_city', 'frontier_city',
    ]);
    expect(deriveSettlementTags(terminator, planet, venus, tuning, 'venus_phase_bio')
      .map((tag) => tag.id)).toEqual(['terminator_city']);
  });

  it('derives regional culture tags in one authored precedence order', () => {
    const city = { ...settlement('isidis', 'surface', 600_000, false, 'mars_isidis', 2040),
      planetId: 'mars' as const };
    const planet = makePlanet('mars', { isidis: city });
    const first = deriveSettlementTags(city, planet, mars, tuning, 'mars_phase_bio')
      .map((tag) => tag.id);
    expect(first).toEqual(deriveSettlementTags(city, planet, mars, tuning, 'mars_phase_bio')
      .map((tag) => tag.id));
    expect(first).toEqual(expect.arrayContaining([
      'industrial_heartland', 'garden_city', 'coastal_metropolis',
    ]));
    const positions = first.map((id) => tuning.identity.tags.findIndex((tag) => tag.id === id));
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
  });
});

function makePlanet(planetId: 'mars' | 'venus', settlements: Record<string, SettlementState>):
  PlanetColonizationState {
  return { planetId, isUnlocked: true, unlockedByPolicyId: 'test',
    unlockedSettlementTypes: planetId === 'mars' ? ['surface'] : ['cloud'],
    availableSettlers: 100_000, earthSettlerReserve: 0, earthSettlerQueue: 0,
    earthSettlerTransits: [], settlements, commitments: [], lastSimulatedYear: 2033,
    lastSettlerGrantYear: 2033, lastProjectionPhaseId: null, completedTransitionIds: [],
    cloudSettlementProjects: {}, historicalFacts: emptyHistory() };
}

function settlement(id: string, type: SettlementState['type'], population: number,
  isCapital: boolean, regionId: string | null, foundedYear: number): SettlementState {
  return { id, name: id[0].toUpperCase() + id.slice(1), planetId: 'venus', regionId,
    plannedRegionId: null, type, foundedYear, population, growthAnchorPopulation: population,
    growthAnchorYear: foundedYear, developmentStage: 'developed',
    completedDevelopmentInvestments: 2,
    investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, isCapital,
    cloudSettlementState: type === 'cloud' ? 'natural_buoyancy' : null, transitionState: null };
}

function founding(id: string, settlementId: string, name: string): FoundingCommitment {
  return { id, kind: 'founding', planetId: 'mars', settlementId, settlementName: name,
    settlementType: 'surface', regionId: settlementId === 'a' ? 'mars_elysium' : 'mars_borealis',
    settlersCommitted: 10_000, investmentPresetId: 'standard',
    mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    startedYear: 2033, completionYear: 2040 };
}

function emptyHistory() {
  return { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null };
}
