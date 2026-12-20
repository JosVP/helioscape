import { afterEach, describe, expect, it } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { makeRegionSizeSnapshot } from '@app/core/testing/colonization-region-size-test-fixtures';
import { resolveOrdinaryPopulationCapacity } from '@app/core/systems/colonization/colonization-population-capacity';
import { getSettlementTier } from '@app/core/systems/colonization/colonization-tier';
import { getSettlementProduction } from '@app/core/systems/colonization/colonization-production';
import type { PreparedOrdinarySettlementDetail } from './colonization-preparation.model';
import { getCoherentColonizationPreparation } from './colonization-preparation-guard';
import { catalogPreparation, readScale, renderScale } from './colonization-region-scale.integration-helpers';

afterEach(() => TestBed.resetTestingModule());

describe('Plan10E analytical catalog to Angular region scale', () => {
  // Area of each band = width radians × sin(2°). Median width = 4°.
  // sqrt(1/4) clamps to .7; sqrt(4/4) = 1; sqrt(9/4) = 1.5.
  it.each([
    ['region-0', 'Small', 0.7, 1_050_000, 2_100_000, 1],
    ['region-1', 'Medium', 1, 1_500_000, 3_000_000, 4],
    ['region-2', 'Large', 1.5, 2_250_000, 4_500_000, 9],
  ] as const)('%s preserves analytical area/category and core C capacities',
    (id, label, multiplier, current, forecast, width) => {
      const { catalog, detail, model } = catalogPreparation(makeRegionSizeSnapshot(), id);
      const size = detail.regionScale.regionSize;
      expect(size.read).toMatchObject({ status: 'ready', mapId: 'integration-map', planetId: 'mars',
        regionId: id, groupId: 'mars-surface-coastal', category: label.toLowerCase(), multiplier });
      if (size.read.status !== 'ready') throw new Error('Expected complete group');
      expect(size.read.steradians).toBeCloseTo(width * Math.PI / 180 * Math.sin(2 * Math.PI / 180), 12);
      expect(size.read.medianSteradians).toBeCloseTo(4 * Math.PI / 180 * Math.sin(2 * Math.PI / 180), 12);
      const read = readScale(detail);
      for (const [stars, expected, capacity] of [[2, current, read.current], [4, forecast, read.forecast]] as const) {
        expect(capacity).toMatchObject({ status: 'ready', softCapacity: expected });
        expect(capacity).toEqual(resolveOrdinaryPopulationCapacity({ planetId: 'mars', regionId: id,
          regionSize: size, populationTuning: model.economy?.populationTuning, habitabilityStars: stars }));
      }
      const { host } = renderScale(detail);
      expect(host.textContent).toContain(`Region size: ${label}`);
      expect(host.querySelector('.colonization-preparation__scale')?.textContent)
        .toContain(`approximately ${current.toLocaleString()} residents`);
      expect(host.querySelector('.colonization-preparation__scale--projected')?.textContent)
        .toContain(`approximately ${forecast.toLocaleString()} residents`);
      expect(host.querySelectorAll('dt')).toHaveLength(3);
      expect(host.textContent).toContain('not a hard limit');
      expect(host.textContent).toContain('Preparation sample—not live founding authority');
      expect(catalog.getRegionSize('mars', id)).toBe(size);
    });

  it.each(['venus-surface-coastal', 'venus-underwater'] as const)(
    'keeps %s identity and analytical capacity independent', groupId => {
      const id = groupId === 'venus-underwater' ? 'region-3' : 'region-0';
      const { detail, model } = catalogPreparation(makeRegionSizeSnapshot('venus'), id);
      expect(model.economy?.settlements).toHaveLength(6);
      expect(detail.regionScale.regionSize.read).toMatchObject({ groupId, multiplier: 0.7, category: 'small' });
      expect(readScale(detail).current).toMatchObject({ status: 'ready', softCapacity: 1_050_000 });
      const { host } = renderScale(detail);
      expect(host.textContent).toContain('Region size: Small');
      expect(host.textContent).toContain(`approximately ${(2_100_000).toLocaleString()} residents`);
    });

  it('saturates large area at 1.5 without losing its analytical footprint or category', () => {
    const { detail } = catalogPreparation(makeRegionSizeSnapshot('mars', 'large-map', [1, 4, 36]), 'region-2');
    const size = detail.regionScale.regionSize.read;
    expect(size).toMatchObject({ status: 'ready', category: 'large', multiplier: 1.5 });
    if (size.status !== 'ready') throw new Error('Expected complete group');
    expect(size.steradians).toBeCloseTo(36 * Math.PI / 180 * Math.sin(2 * Math.PI / 180), 12);
    expect(readScale(detail).current).toMatchObject({ status: 'ready', softCapacity: 2_250_000 });
    const { host } = renderScale(detail);
    expect(host.textContent).toContain('Region size: Large');
    expect(host.textContent).toContain(`approximately ${(4_500_000).toLocaleString()} residents`);
  });

  it('changes only capacity with current/forecast Habitability and keeps numbers after hiding art', () => {
    const { catalog, detail, model } = catalogPreparation();
    if (!detail.forecast) throw new Error('Expected forecast');
    const size = detail.regionScale.regionSize;
    const { fixture, host } = renderScale(detail);
    const changed = { ...detail, current: { ...detail.current, habitabilityStars: 1 },
      forecast: { ...detail.forecast, characteristics: { ...detail.forecast.characteristics, habitabilityStars: 5 } } };
    const coherent = { ...model, detail: changed };
    expect(getCoherentColonizationPreparation(coherent, 'mars')).toBe(coherent);
    expect(readScale(changed).current).toMatchObject({ status: 'ready', softCapacity: 525_000 });
    expect(readScale(changed).forecast).toMatchObject({ status: 'ready', softCapacity: 2_625_000 });
    fixture.componentRef.setInput('detail', changed);
    fixture.detectChanges();
    expect(host.querySelector('img')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();
    expect(host.querySelector('img')).toBeNull();
    expect(host.textContent).toContain(`approximately ${(525_000).toLocaleString()} residents`);
    expect(host.textContent).toContain(`approximately ${(2_625_000).toLocaleString()} residents`);
    expect(host.textContent).toContain('Region size: Small');
    expect(readScale(changed).regionSize).toEqual(size);
    expect(catalog.getRegionSize('mars', detail.id)).toBe(size);
  });

  it('keeps one-star scale equal for every focus while five-star Fertility remains productive', () => {
    const { detail, model } = catalogPreparation();
    const economy = model.economy;
    if (!economy) throw new Error('Expected economy');
    const labels = economy.settlements.map(row => {
      const settlement = { ...row.settlement, regionId: detail.id, population: 100_000 };
      const characteristics = { ...row.characteristics, habitabilityStars: 1, fertilityStars: 5 };
      const query = { settlement, characteristics, regionSize: detail.regionScale.regionSize,
        economyTuning: economy.economyTuning, populationTuning: economy.populationTuning };
      const production = getSettlementProduction(query);
      expect(production.status).toBe('ready');
      if (settlement.primaryFocus === 'agriculture') {
        const poor = getSettlementProduction({ ...query, characteristics: { ...characteristics, fertilityStars: 1 } });
        if (production.status !== 'ready' || poor.status !== 'ready') throw new Error('Expected role outputs');
        expect(production.primaryAnnualProduction.food).toBeGreaterThan(poor.primaryAnnualProduction.food);
      }
      if (settlement.kind !== 'ordinary') throw new Error('Expected ordinary record');
      const supplied: PreparedOrdinarySettlementDetail = { kind: 'settlement', settlement,
        locationName: detail.name, current: characteristics, forecast: null, regionScale: detail.regionScale,
        production, nextPopulationThreshold: null, growthPercent: null, secondaryRule: null };
      const coherent = { ...model, detail: supplied, founding: null };
      expect(getCoherentColonizationPreparation(coherent, 'mars')).toBe(coherent);
      const { host } = renderScale(supplied);
      expect(host.textContent).toContain(`approximately ${(525_000).toLocaleString()} residents`);
      return host.querySelector('.colonization-preparation__scale')?.textContent;
    });
    expect(new Set(labels).size).toBe(1);
  });

  it('floors informative capacity but ceilings exact tier thresholds, never rounding residents up', () => {
    const { detail, model } = catalogPreparation();
    const tuning = detail.regionScale.populationTuning, economy = model.economy;
    if (!tuning || !economy) throw new Error('Expected tunings');
    // 750000.3 × 2 × .7 = 1050000.42; × .15 = 157500.063.
    const populationTuning = { ...tuning, softCapacityPerHabitabilityStar: 750_000.3 };
    const fractional = { ...detail, regionScale: { ...detail.regionScale, populationTuning } };
    const coherent = { ...model, detail: fractional, economy: { ...economy, populationTuning } };
    expect(getCoherentColonizationPreparation(coherent, 'mars')).toBe(coherent);
    expect(readScale(fractional).current).toMatchObject({ status: 'ready' });
    const read = readScale(fractional).current;
    if (read.status !== 'ready') throw new Error('Expected capacity');
    expect(read.softCapacity).toBeCloseTo(1_050_000.42, 6);
    const { host } = renderScale(fractional);
    expect(host.textContent).toContain(`approximately ${(1_050_000).toLocaleString()} residents`);
    expect(host.textContent).toContain(`approximately ${(2_100_000).toLocaleString()} residents`);
    // 40% = 420000.168; 75% = 787500.315. All thresholds round up, display rounds down.
    for (const [floor, before, after] of [[157_500, 'pioneer', 'established'],
      [420_000, 'established', 'developed'], [787_500, 'developed', 'highly_developed']] as const) {
      for (const [population, tier] of [[floor, before], [floor + 1, after], [floor + 2, after]] as const) {
        expect(getSettlementTier({ settlement: { ...economy.settlements[0].settlement, population },
          regionSize: detail.regionScale.regionSize, habitabilityStars: 2, populationTuning,
          economyTuning: economy.economyTuning })).toMatchObject({ status: 'ready', tier });
      }
    }
  });

  it('shows the fixed zero-star capacity as forecast alongside current catalog capacity', () => {
    const { detail, model } = catalogPreparation();
    if (!detail.forecast) throw new Error('Expected forecast');
    const zero = { ...detail, forecast: { ...detail.forecast,
      characteristics: { ...detail.forecast.characteristics, habitabilityStars: 0 } } };
    const coherent = { ...model, detail: zero };
    expect(getCoherentColonizationPreparation(coherent, 'mars')).toBe(coherent);
    expect(readScale(zero).current).toMatchObject({ status: 'ready', softCapacity: 1_050_000 });
    expect(readScale(zero).forecast).toMatchObject({ status: 'ready', softCapacity: 250_000,
      factors: { kind: 'sealed_pioneer', capacity: 250_000 } });
    const { host } = renderScale(zero);
    expect(host.querySelector('.colonization-preparation__scale')?.textContent)
      .toContain(`approximately ${(1_050_000).toLocaleString()} residents`);
    expect(host.querySelector('.colonization-preparation__scale--projected')?.textContent)
      .toContain(`approximately ${(250_000).toLocaleString()} residents`);
    expect(host.textContent).toContain('Region size: Small');
  });
});