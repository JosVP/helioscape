import { describe, expect, it } from 'vitest';
import economyJson from '../../../../public/data/colonization/economy.json';
import profilesJson from '../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import cloudSitesJson from '../../../../public/data/colonization/cloud-sites.json';
import {
  isColonizationContractDefinitions, isColonizationEconomyDefinitions, isRequiredCivilizationProfiles,
} from './colonization-contract-definitions.validation';

describe('prepared colonization definitions', () => {
  it('accepts authored required data with no approval-dependent defaults', () => {
    const definitions = { ...economyJson, profiles: profilesJson, focuses: focusesJson, cloudSites: cloudSitesJson };
    expect(isColonizationContractDefinitions(definitions)).toBe(true);
    expect(Object.hasOwn(definitions, 'terminator')).toBe(false);
    expect(Object.hasOwn(definitions, 'outposts')).toBe(false);
  });

  it.each(['economy', 'population', 'profiles', 'focuses', 'cloudSites'])('requires %s', key => {
    const definitions: Record<string, unknown> = { ...economyJson, profiles: profilesJson,
      focuses: focusesJson, cloudSites: cloudSitesJson };
    delete definitions[key];
    expect(isColonizationContractDefinitions(definitions)).toBe(false);
  });

  it.each([null, undefined, [], {}, { ...economyJson, extra: true },
    { ...economyJson, population: undefined }, { ...economyJson, economy: null }])(
    'rejects malformed economy/population shapes: %j', value => {
      expect(isColonizationEconomyDefinitions(value)).toBe(false);
    });

  it('rejects invalid quantities and incomplete star tables', () => {
    const value = structuredClone(economyJson);
    value.economy.productionPerResidentYear.food = Number.NaN;
    expect(isColonizationEconomyDefinitions(value)).toBe(false);
    value.economy.productionPerResidentYear.food = -1;
    expect(isColonizationEconomyDefinitions(value)).toBe(false);
    expect(isColonizationEconomyDefinitions({ ...economyJson,
      economy: { ...economyJson.economy, starModifiers: { 1: 0.4 } } })).toBe(false);
  });

  it('requires provisional editable size tuning throughout required definitions', () => {
    expect(economyJson.population.regionSize).toEqual({ relationship: 'square-root',
      minimumMultiplier: 0.7, maximumMultiplier: 1.5 });
    const { regionSize: _size, ...missing } = economyJson.population;
    for (const population of [missing, { ...economyJson.population, regionSize: null },
      { ...economyJson.population, regionSize: { ...economyJson.population.regionSize, referenceAreas: {} } },
    ]) {
      const economy = { ...economyJson, population };
      expect(isColonizationEconomyDefinitions(economy)).toBe(false);
      expect(isColonizationContractDefinitions({ ...economy, profiles: profilesJson,
        focuses: focusesJson, cloudSites: cloudSitesJson })).toBe(false);
    }
    expect(isColonizationEconomyDefinitions({ ...economyJson, population: {
      ...economyJson.population, regionSize: { relationship: 'square-root',
        minimumMultiplier: 0.6, maximumMultiplier: 1.8 },
    } })).toBe(true);
  });

  it('keeps profile targets independently authored', () => {
    const profiles = structuredClone(profilesJson);
    profiles.mars.populationTarget = 11000000;
    expect(isRequiredCivilizationProfiles(profiles)).toBe(true);
    expect(profiles.venus_spun.populationTarget).toBe(10000000);
    expect(profiles.venus_unspun.populationTarget).toBe(7000000);
  });

  it.each(['mars', 'venus_spun', 'venus_unspun'] as const)('requires unlock and all resources for %s', id => {
    for (const index of [0, 1, 2, 3]) {
      const profiles = structuredClone(profilesJson);
      profiles[id].conditions.splice(index, 1);
      expect(isRequiredCivilizationProfiles(profiles)).toBe(false);
    }
  });

  it('rejects duplicate unlock/coverage conditions rather than counting them as coverage', () => {
    const profiles = structuredClone(profilesJson);
    profiles.mars.conditions[2] = structuredClone(profiles.mars.conditions[1]);
    expect(isRequiredCivilizationProfiles(profiles)).toBe(false);
    profiles.mars.conditions = structuredClone(profilesJson.mars.conditions);
    profiles.mars.conditions.push({ kind: 'colonization_unlocked' });
    expect(isRequiredCivilizationProfiles(profiles)).toBe(false);
  });

  it('requires exactly full production coverage and matching profile identities', () => {
    const profiles = structuredClone(profilesJson);
    profiles.mars.conditions[1].minimumRatio = 0.9;
    expect(isRequiredCivilizationProfiles(profiles)).toBe(false);
    expect(isRequiredCivilizationProfiles({ ...profilesJson, mars: profilesJson.venus_spun })).toBe(false);
    const { venus_unspun: _unspun, ...missing } = profilesJson;
    expect(isRequiredCivilizationProfiles(missing)).toBe(false);
    expect(isRequiredCivilizationProfiles({ ...profilesJson, extra: profilesJson.mars })).toBe(false);
  });

  it.each([
    { kind: 'environment_diversity', environments: ['cloud', 'underwater'], minimumDistinct: 2 },
    { kind: 'environment_diversity', environments: ['cloud', 'terminator', 'underwater'], minimumDistinct: 1 },
    { kind: 'environment_diversity', environments: ['cloud', 'cloud', 'underwater'], minimumDistinct: 2 },
    { kind: 'environment_diversity', environments: ['cloud', 'surface', 'underwater'], minimumDistinct: 2 },
  ])('rejects wrong unspun diversity shape: %j', condition => {
    const profile = { ...profilesJson.venus_unspun,
      conditions: [...profilesJson.venus_unspun.conditions.slice(0, 4), condition,
        profilesJson.venus_unspun.conditions[5]] };
    expect(isRequiredCivilizationProfiles({ ...profilesJson, venus_unspun: profile })).toBe(false);
  });

  it.each([
    { kind: 'ordinary_development', environment: 'underwater', minimumTier: 'established' },
    { kind: 'ordinary_development', environment: 'surface', minimumTier: 'developed' },
    { kind: 'ordinary_development', environment: 'terminator', minimumTier: 'developed' },
    { kind: 'terminator_commissioned' },
  ])('rejects speculative/non-Developed unspun qualification: %j', condition => {
    const profile = { ...profilesJson.venus_unspun,
      conditions: [...profilesJson.venus_unspun.conditions.slice(0, 5), condition] };
    expect(isRequiredCivilizationProfiles({ ...profilesJson, venus_unspun: profile })).toBe(false);
  });

  it.each(['terminator', 'outposts'])('rejects malformed present %s approval data', key => {
    const definitions = { ...economyJson, profiles: profilesJson, focuses: focusesJson, cloudSites: cloudSitesJson };
    for (const value of [undefined, null, {}]) {
      expect(isColonizationContractDefinitions({ ...definitions, [key]: value })).toBe(false);
    }
    expect(isColonizationContractDefinitions({ ...definitions, defaultFocus: 'agriculture' })).toBe(false);
  });
});