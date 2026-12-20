import { describe, expect, it } from 'vitest';
import type { CloudSettlementPopulationConfig } from './colonization-cloud-settlement.model';
import { isCloudSettlementPopulationConfig } from './colonization-cloud-population.validation';
import { validateColonizationData } from './colonization.validation';
import sharedJson from '../../../../public/data/colonization/shared.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData } from './colonization.model';
import type { TerraformingData } from './terraforming.model';
import { marsColonization, venusColonization } from '../testing/colonization-test-data';

const population: CloudSettlementPopulationConfig = {
  establishedThreshold: 142_500,
  developedThreshold: 381_250,
  highlyDevelopedThreshold: 723_750,
  hardCapacity: 973_750,
};

describe('cloud settlement population config', () => {
  it('accepts the approved ordered thresholds below hard capacity', () => {
    expect(isCloudSettlementPopulationConfig(population)).toBe(true);
  });

  it('rejects missing, extra, fractional, unsafe and unordered population limits', () => {
    for (const patch of [
      { establishedThreshold: undefined },
      { hardCapacity: Number.MAX_SAFE_INTEGER + 1 },
      { developedThreshold: 142_500 },
      { highlyDevelopedThreshold: 973_750 },
      { hardCapacity: 723_750 },
      { extra: 1 },
    ]) {
      expect(isCloudSettlementPopulationConfig({ ...population, ...patch })).toBe(false);
    }
  });

  it('rejects malformed authored cloud population rules during data validation', () => {
    const config = venusColonization.cloudSettlements;
    if (!config) throw new Error('Missing Venus cloud-settlement config');
    const planets = [marsColonization, { ...venusColonization, cloudSettlements: {
      ...config, population: { ...population, hardCapacity: 723_750 },
    } }] as unknown as ColonizationPlanetDefinition[];
    expect(() => validateColonizationData(sharedJson as unknown as ColonizationSharedData, planets,
      terraformingJson as unknown as TerraformingData)).toThrow(/transition capabilities are incomplete or invalid/);
  });
});
