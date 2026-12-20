import { describe, expect, it } from 'vitest';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../public/data/colonization/shared.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import type { ColonizationPlanetDefinition, ColonizationSharedData } from './colonization.model';
import type { TerraformingData } from './terraforming.model';
import { validateColonizationData } from './colonization.validation';

describe('Venus transition capability validation', () => {
  it('keeps cloud transitions separate from the gated Terminator project', () => {
    expect(venusColonization.cloudSettlements?.transitionCapabilities.map((capability) => capability.path))
      .toEqual(['terrestrial', 'marine', 'remain_aloft']);

    const cloudSettlements = venusColonization.cloudSettlements;
    if (!cloudSettlements) throw new Error('Missing Venus cloud-settlement data');
    const terminatorCapability = {
      ...cloudSettlements.transitionCapabilities[0],
      id: 'venus_cloud_to_terminator',
      path: 'terminator',
      targetType: 'terminator',
    };
    const invalidVenus = {
      ...venusColonization,
      cloudSettlements: {
        ...cloudSettlements,
        transitionCapabilities: [...cloudSettlements.transitionCapabilities, terminatorCapability],
      },
    } as unknown as ColonizationPlanetDefinition;
    const planets = [marsColonization, invalidVenus] as unknown as ColonizationPlanetDefinition[];

    expect(() => validateColonizationData(
      sharedJson as unknown as ColonizationSharedData,
      planets,
      terraformingJson as unknown as TerraformingData,
    )).toThrow(/Venus transition capabilities are incomplete or invalid/);
  });
});
