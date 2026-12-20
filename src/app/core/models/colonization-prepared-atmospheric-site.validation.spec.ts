import { describe, expect, it } from 'vitest';
import sitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import { isCloudSiteDefinition } from './colonization-site.validation';
import { isPreparedAtmosphericSiteDefinition, isPreparedAtmosphericSiteDefinitions } from './colonization-prepared-atmospheric-site.validation';
import { resolveCloudSiteCharacteristics } from '../systems/colonization/colonization-characteristics';

describe('prepared atmospheric site authoring', () => {
  it('loads three explicitly provisional sites without altering the core definition', () => {
    expect(isPreparedAtmosphericSiteDefinitions(sitesJson)).toBe(true);
    expect(sitesJson.map(site => site.definition.id)).toEqual([
      'venus-cloud-site-north', 'venus-cloud-site-equator', 'venus-cloud-site-south']);
    expect(sitesJson.map(site => site.position)).toEqual([
      { latitudeDegrees: 45, longitudeDegrees: 0 }, { latitudeDegrees: 0, longitudeDegrees: 120 },
      { latitudeDegrees: -45, longitudeDegrees: -120 }]);
    for (const site of sitesJson) {
      expect(site.authoringStatus).toBe('placeholder');
      expect(site.displayName).toContain('(placeholder)');
      expect(site.description).toContain('NEW PLACEHOLDER AUTHORING');
      expect(isCloudSiteDefinition(site.definition)).toBe(true);
      expect(isCloudSiteDefinition({ ...site.definition, displayName: site.displayName })).toBe(false);
      expect(site.definition.allowedFocuses).toEqual(['agriculture', 'city']);
      for (const key of ['regionId', 'altitude', 'temperature', 'upkeep', 'health', 'maximumSettlements', 'tier']) {
        expect(site).not.toHaveProperty(key);
        expect(site.definition).not.toHaveProperty(key);
      }
    }
  });

  it.each(['pioneer', 'established', 'developed', 'highly_developed'])(
    'keeps 3/3/0 independent of any surface tier %s', () => {
      if (!isPreparedAtmosphericSiteDefinitions(sitesJson)) throw new Error('Invalid roster');
      for (const site of sitesJson) {
        expect(resolveCloudSiteCharacteristics(site.definition)).toMatchObject({
          fertilityStars: 3, habitabilityStars: 3, authoredMineralsStars: 0,
          effectiveMineralsStars: 0, miningForbidden: true });
      }
    });

  it.each(['definition', 'neighborSiteIds', 'displayName', 'description', 'position', 'authoringStatus'])(
    'requires %s', key => {
    const value: Record<string, unknown> = structuredClone(sitesJson[0]);
    delete value[key];
    expect(isPreparedAtmosphericSiteDefinition(value)).toBe(false);
    expect(isPreparedAtmosphericSiteDefinition({ ...sitesJson[0], [key]: undefined })).toBe(false);
  });

  it.each([null, undefined, [], {}, '', 2])('rejects missing or malformed roster %j', value => {
    expect(isPreparedAtmosphericSiteDefinitions(value)).toBe(false);
  });

  it.each([NaN, Infinity, -Infinity, 91, -91, '45', null])('rejects invalid latitude %j', latitudeDegrees => {
    expect(isPreparedAtmosphericSiteDefinition({ ...sitesJson[0], position: { latitudeDegrees, longitudeDegrees: 0 } })).toBe(false);
  });
  it.each([NaN, Infinity, -Infinity, 181, -181, '0', null])('rejects invalid longitude %j', longitudeDegrees => {
    expect(isPreparedAtmosphericSiteDefinition({ ...sitesJson[0], position: { latitudeDegrees: 45, longitudeDegrees } })).toBe(false);
  });

  it('rejects duplicate identities, coordinates and normalized display names', () => {
    for (const duplicate of [{ definition: sitesJson[0].definition }, { position: sitesJson[0].position },
      { displayName: ` ${sitesJson[0].displayName.toUpperCase()} ` }]) {
      expect(isPreparedAtmosphericSiteDefinitions([sitesJson[0], { ...sitesJson[1], ...duplicate }])).toBe(false);
    }
  });

  it('rejects unknown, self-referential, repeated and asymmetric reach edges', () => {
    const invalidGraphs = [
      [sitesJson[0], { ...sitesJson[1], neighborSiteIds: ['missing-site', 'venus-cloud-site-south'] },
        sitesJson[2]],
      [{ ...sitesJson[0], neighborSiteIds: ['venus-cloud-site-north'] }, sitesJson[1], sitesJson[2]],
      [{ ...sitesJson[0], neighborSiteIds: ['venus-cloud-site-equator', 'venus-cloud-site-equator'] },
        sitesJson[1], sitesJson[2]],
      [sitesJson[0], { ...sitesJson[1], neighborSiteIds: ['venus-cloud-site-south'] }, sitesJson[2]],
    ];
    for (const graph of invalidGraphs) expect(isPreparedAtmosphericSiteDefinitions(graph)).toBe(false);
  });

  it('rejects extra fields, empty copy, unapproved status, Mining and changed traits', () => {
    for (const value of [{ ...sitesJson[0], regionId: 'surface' }, { ...sitesJson[0], displayName: ' ' },
      { ...sitesJson[0], description: '' }, { ...sitesJson[0], authoringStatus: 'approved' },
      { ...sitesJson[0], definition: { ...sitesJson[0].definition, allowedFocuses: ['agriculture', 'mining'] } },
      { ...sitesJson[0], definition: { ...sitesJson[0].definition, characteristics: { fertility: 3, habitability: 3, minerals: 1 } } }]) {
      expect(isPreparedAtmosphericSiteDefinition(value)).toBe(false);
    }
  });

  it('rejects hidden, inherited, symbol, getter and hostile array values without reads', () => {
    let reads = 0;
    const value = structuredClone(sitesJson[0]);
    Object.defineProperty(value.position, 'latitudeDegrees', { enumerable: true, get: () => { reads++; return 45; } });
    expect(isPreparedAtmosphericSiteDefinition(value)).toBe(false);
    expect(reads).toBe(0);
    expect(isPreparedAtmosphericSiteDefinition(Object.create(sitesJson[0]))).toBe(false);
    expect(isPreparedAtmosphericSiteDefinition({ ...sitesJson[0], [Symbol('extra')]: 1 })).toBe(false);
    const hidden = structuredClone(sitesJson[0]);
    Object.defineProperty(hidden, 'description', { enumerable: false });
    expect(isPreparedAtmosphericSiteDefinition(hidden)).toBe(false);
    const focuses = ['agriculture', 'city'];
    Object.setPrototypeOf(focuses, { every: () => { reads++; return true; } });
    expect(isPreparedAtmosphericSiteDefinition({ ...sitesJson[0], definition: {
      ...sitesJson[0].definition, allowedFocuses: focuses } })).toBe(false);
    expect(reads).toBe(0);
  });
});