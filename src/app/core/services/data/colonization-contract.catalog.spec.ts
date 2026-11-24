import { describe, expect, expectTypeOf, it } from 'vitest';
import economyJson from '../../../../../public/data/colonization/economy.json';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../../public/data/colonization/settlement-focuses.json';
import cloudSitesJson from '../../../../../public/data/colonization/cloud-sites.json';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import type { SettlementFocusDefinition } from '../../models/colonization-focus.model';
import { ColonizationContractCatalog } from './colonization-contract.catalog';
import { ColonizationDataCatalog } from './colonization-data.catalog';

describe('ColonizationContractCatalog preparation', () => {
  it('throws before loading instead of providing empty/default definitions', () => {
    const catalog = new ColonizationContractCatalog();
    for (const read of [() => catalog.getDefinitions(), () => catalog.getEconomyTuning(),
      () => catalog.getPopulationTuning(), () => catalog.getCivilizationProfile('mars'),
      () => catalog.getSettlementFocus('city'), () => catalog.getSettlementFocuses(),
      () => catalog.getCloudSites(), () => catalog.getCloudSite('missing')]) {
      expect(read).toThrow('colonization contracts not loaded');
    }
  });

  it('returns typed readonly deeply frozen records, including already shallow-frozen parents', () => {
    const definitions = Object.freeze(structuredClone({ ...economyJson, profiles: profilesJson,
      focuses: focusesJson, cloudSites: cloudSitesJson }));
    const catalog = new ColonizationContractCatalog();
    catalog.loadContracts(definitions);
    expectTypeOf(catalog.getSettlementFocuses()).toEqualTypeOf<readonly SettlementFocusDefinition[]>();
    expectTypeOf(catalog.getCloudSites()).toEqualTypeOf<readonly PreparedAtmosphericSiteDefinition[]>();
    expect(catalog.getCloudSites()).toEqual(cloudSitesJson);
    expect(catalog.getCloudSite('venus-cloud-site-north')).toBe(catalog.getCloudSites()[0]);
    expect(() => catalog.getCloudSite('missing')).toThrow('no prepared atmospheric site');
    expect(Reflect.set(catalog.getCloudSites()[0].position, 'latitudeDegrees', 1)).toBe(false);
    const assertFrozen = (value: unknown): void => {
      if (typeof value !== 'object' || value === null) return;
      expect(Object.isFrozen(value)).toBe(true);
      Object.values(value).forEach(assertFrozen);
    };
    assertFrozen(catalog.getDefinitions());
    expect(Reflect.set(catalog.getEconomyTuning().starModifiers, '3', 99)).toBe(false);
    expect(Reflect.set(catalog.getPopulationTuning().tierThresholds, 'developed', 0.1)).toBe(false);
    expect(Reflect.set(catalog.getCivilizationProfile('mars'), 'populationTarget', 1)).toBe(false);
    expect(() => Reflect.apply(Array.prototype.push, catalog.getSettlementFocuses(), [{}])).toThrow();
    expect(catalog.getSettlementFocus('agriculture').allowedOrdinaryEnvironments).toEqual(
      ['surface', 'coastal', 'underwater']);
    expect(catalog.getCivilizationProfile('venus_unspun').populationTarget).toBe(7000000);
    expect(catalog.getDefinitions()).not.toHaveProperty('terminator');
    expect(catalog.getDefinitions()).not.toHaveProperty('outposts');
  });

  it('rejects malformed replacements without discarding validated definitions', () => {
    const catalog = new ColonizationContractCatalog();
    catalog.loadContracts(structuredClone({ ...economyJson, profiles: profilesJson,
      focuses: focusesJson, cloudSites: cloudSitesJson }));
    const before = catalog.getDefinitions();
    expect(() => catalog.loadContracts({})).toThrow('invalid prepared colonization contract definitions');
    expect(catalog.getDefinitions()).toBe(before);
  });

  it('leaves the existing active catalog load signature independent', () => {
    const catalog = new ColonizationDataCatalog();
    catalog.loadContracts({ ...structuredClone(economyJson), profiles: structuredClone(profilesJson),
      focuses: structuredClone(focusesJson), cloudSites: structuredClone(cloudSitesJson) });
    expect(catalog.contracts.getEconomyTuning().consumptionPerResidentYear.food).toBe(0.4);
    expect(() => catalog.getShared()).toThrow('colonization data not loaded');
    expect(catalog.getAllPlanets()).toEqual([]);
  });
});