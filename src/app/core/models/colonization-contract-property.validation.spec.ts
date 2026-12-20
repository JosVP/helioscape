import { describe, expect, it } from 'vitest';
import economyJson from '../../../../public/data/colonization/economy.json';
import profilesJson from '../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import cloudSitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import { isColonizationContractDefinitions } from './colonization-contract-definitions.validation';
import { isContractArray } from './colonization-contract-validation';

function definitions(): Record<string, unknown> {
  return structuredClone({ ...economyJson, profiles: profilesJson, focuses: focusesJson, cloudSites: cloudSitesJson });
}

describe('prepared contract property boundary', () => {
  it('rejects hidden invalid required fields instead of losing them through spread', () => {
    for (const key of ['economy', 'population', 'dysonFunding', 'profiles', 'focuses', 'cloudSites']) {
      const input = definitions();
      Object.defineProperty(input, key, { value: null, enumerable: false });
      expect(isColonizationContractDefinitions(input)).toBe(false);
    }
  });

  it('rejects hidden profile conditions and nested data even when valid', () => {
    const input = definitions();
    const profiles = structuredClone(profilesJson);
    Object.defineProperty(profiles, 'mars', { value: { ...profiles.mars, conditions: [] }, enumerable: false });
    expect(isColonizationContractDefinitions({ ...input, profiles })).toBe(false);
    const economy = structuredClone(economyJson.economy);
    Object.defineProperty(economy.starModifiers, '3', { value: 1, enumerable: false });
    expect(isColonizationContractDefinitions({ ...input, economy })).toBe(false);
  });

  it('rejects accessors without invoking their mutable values', () => {
    const input = definitions();
    let reads = 0;
    Object.defineProperty(input, 'economy', { enumerable: true, get: () => {
      reads += 1;
      return structuredClone(economyJson.economy);
    } });
    expect(isColonizationContractDefinitions(input)).toBe(false);
    expect(reads).toBe(0);
  });

  it('rejects accessor, hidden and extra array properties', () => {
    for (const enumerable of [false, true]) {
      const values = ['city'];
      Object.defineProperty(values, '0', { enumerable, get: () => 'city' });
      expect(isContractArray(values)).toBe(false);
    }
    const hidden = ['city'];
    Object.defineProperty(hidden, '0', { value: 'city', enumerable: false });
    expect(isContractArray(hidden)).toBe(false);
    const extra = Object.assign(['city'], { ignored: { mutable: true } });
    expect(isContractArray(extra)).toBe(false);
    expect(isContractArray(Object.freeze(['city']))).toBe(true);
  });
});