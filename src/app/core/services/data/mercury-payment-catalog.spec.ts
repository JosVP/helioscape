import { describe, expect, it } from 'vitest';
import type { MercuryMapData, MercuryOnboardingData, MercuryUpgradesData } from '@app/core/models';
import { MercuryDataCatalog } from './mercury-data.catalog';

const map: MercuryMapData = { gridCols: 128, gridRows: 128, terrainRules: [], craterOverrides: [],
  slots: [], miningLocations: [], startingZones: [] };
const onboarding: MercuryOnboardingData = { intro: { title: '', body: '' }, steps: [],
  outro: { title: '', body: '' } };
function upgrades(multiplier: number): MercuryUpgradesData {
  return { upgrades: [], overdrive: { tiers: [] },
    molecularFabrication: { mercuryMinedResourceCostMultiplier: multiplier } };
}

describe('Molecular Fabrication catalogue coefficient', () => {
  it('exposes the global coefficient without an order allowlist', () => {
    const catalog = new MercuryDataCatalog();
    catalog.load([], [], [], upgrades(0.9), map, onboarding);
    expect(catalog.getMolecularFabricationCostMultiplier()).toBe(0.9);
  });
  it.each([0, -0.1, 1, 1.1, Number.NaN])('rejects invalid coefficient %s atomically', multiplier => {
    const catalog = new MercuryDataCatalog();
    catalog.load([], [], [], upgrades(0.9), map, onboarding);
    expect(() => catalog.load([], [], [], upgrades(multiplier), map, onboarding)).toThrow();
    expect(catalog.getMolecularFabricationCostMultiplier()).toBe(0.9);
  });
});
