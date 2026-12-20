import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationPreparedDetailComponent } from './colonization-prepared-detail.component';
import { preparedRegion, focuses } from './colonization-preparation.spec-helpers';
import { economyRow } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import type { PreparedRegionLocationDetail } from './colonization-preparation.model';

function render(detail: unknown) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(ColonizationPreparedDetailComponent);
  fixture.componentRef.setInput('focuses', focuses);
  fixture.componentRef.setInput('detail', detail);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

function scaledRegion(multiplier: number, category: 'small' | 'medium' | 'large'): PreparedRegionLocationDetail {
  const detail = preparedRegion(multiplier);
  const size = detail.regionScale.regionSize;
  if (size.read.status !== 'ready') throw new Error('Expected ready size fixture');
  return { ...detail, regionScale: { ...detail.regionScale,
    regionSize: { ...size, read: { ...size.read, category, steradians: multiplier * multiplier } } } };
}

describe('prepared detail ordinary scale', () => {
  it.each([[0.7, 'small', 'Small'], [1, 'medium', 'Medium'], [1.4, 'large', 'Large']] as const)(
    'shows scaled %s category without a fourth characteristic', (multiplier, category, label) => {
      const detail = scaledRegion(multiplier, category);
      const { host } = render(detail);
      expect(host.textContent).toContain(`Region size: ${label}`);
      const perStar = detail.regionScale.populationTuning?.softCapacityPerHabitabilityStar;
      if (perStar === undefined) throw new Error('Expected explicit tuning');
      expect(host.textContent).toContain(`Estimated settlement scale: approximately ${
        Math.floor(perStar * multiplier * detail.current.habitabilityStars).toLocaleString()} residents`);
      expect(host.querySelectorAll('dt')).toHaveLength(3);
      expect(host.textContent).toContain('Soft population capacity, not a hard limit; Habitability determines capacity');
      expect(host.textContent).toContain('Preparation sample—not live founding authority');
      expect(host.querySelector('input[type="range"]')).toBeNull();
    },
  );
  it('keeps scale and numerical projections visible when artwork is hidden', () => {
    const { fixture, host } = render(preparedRegion());
    const scale = host.querySelector('.colonization-preparation__scale')?.textContent;
    const forecast = host.querySelector('.colonization-preparation__scale--projected')?.textContent;
    expect(forecast).toContain('Projected estimated settlement scale: approximately');
    expect(host.querySelector('img')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('.colonization-preparation__scale')?.textContent).toBe(scale);
    expect(host.querySelector('.colonization-preparation__forecast')?.textContent).toContain(forecast);
  });
  it('floors fractional current and forecast capacity in the actual detail', () => {
    const detail = preparedRegion();
    const tuning = detail.regionScale.populationTuning;
    if (!tuning) throw new Error('Expected explicit tuning');
    const { host } = render({ ...detail, regionScale: { ...detail.regionScale,
      populationTuning: { ...tuning, softCapacityPerHabitabilityStar: 700_000.3 } } });
    expect(host.querySelector('.colonization-preparation__scale')?.textContent)
      .toContain(`approximately ${(2_100_000).toLocaleString()} residents`);
    expect(host.querySelector('.colonization-preparation__scale--projected')?.textContent)
      .toContain(`approximately ${(3_500_001).toLocaleString()} residents`);
  });
  it('keeps current category when tuning is absent and never invents a forecast', () => {
    const detail = preparedRegion();
    const { host } = render({ ...detail, forecast: null,
      regionScale: { ...detail.regionScale, populationTuning: null } });
    expect(host.textContent).toContain('Region size: Medium');
    expect(host.textContent).toContain('population tuning requires approval');
    expect(host.textContent).not.toContain('approximately');
    expect(host.querySelector('.colonization-preparation__forecast')).toBeNull();
  });
  it.each([true, false])('shows fixed zero-star capacity on either side, preserving the other estimate', currentZero => {
    const detail = preparedRegion();
    if (!detail.forecast) throw new Error('Expected forecast');
    const { host } = render({ ...detail,
      current: { ...detail.current, habitabilityStars: currentZero ? 0 : 3 },
      forecast: { ...detail.forecast, characteristics: {
        ...detail.forecast.characteristics, habitabilityStars: currentZero ? 5 : 0 } } });
    const current = host.querySelector('.colonization-preparation__scale')?.textContent;
    const projected = host.querySelector('.colonization-preparation__scale--projected')?.textContent;
    expect(currentZero ? current : projected).toContain(`approximately ${(250_000).toLocaleString()} residents`);
    expect(currentZero ? projected : current).toContain('approximately');
    expect(current).toContain('Region size: Medium');
  });
  it('uses ordinary settlement identity and Habitability regardless of primary focus', () => {
    const values = focuses.map(focus => {
      const row = economyRow(focus.id);
      const { host } = render({ kind: 'settlement', settlement: row.settlement,
        locationName: 'Prepared ordinary region', current: { ...row.characteristics,
          habitabilityStars: 1, fertilityStars: 5 }, forecast: null,
        regionScale: { ...preparedRegion().regionScale,
          regionSize: populationRegionSize(1, row.settlement.planetId, row.regionSize.read.regionId) },
        production: { status: 'approval_required', reason: 'economy_tuning' },
        nextPopulationThreshold: null, growthPercent: null, secondaryRule: null });
      expect(host.textContent).toContain('Total residents');
      expect(host.textContent).toContain('Habitability determines capacity');
      return host.querySelector('.colonization-preparation__scale')?.textContent;
    });
    expect(new Set(values).size).toBe(1);
    expect(values[0]).toContain('approximately');
  });
  it('rejects foreign or missing scale facts through the existing core read', () => {
    const detail = preparedRegion();
    for (const regionScale of [undefined, { ...detail.regionScale,
      regionSize: populationRegionSize(1, 'venus', detail.id) }]) {
      // Unknown Angular input intentionally exercises malformed facts without loosening models.
      const { host } = render({ ...detail, regionScale,
        id: regionScale ? 'foreign-region' : detail.id });
      expect(host.textContent).toContain('Region size unavailable');
      expect(host.textContent).not.toContain('Region size: Medium');
      expect(host.textContent).not.toContain('approximately');
    }
  });
  it('suppresses ordinary scale for every special branch even with an extra area field', () => {
    const region = preparedRegion();
    const row = economyRow('city');
    const special = [
      { ...region, kind: 'site', environment: 'cloud' },
      { kind: 'settlement', settlement: { ...row.settlement, kind: 'cloud', environment: 'cloud', siteId: 'sky' },
        locationName: 'Cloud site', current: row.characteristics, forecast: region.forecast,
        production: { status: 'approval_required', reason: 'cloud_development' },
        nextPopulationThreshold: null, growthPercent: null, secondaryRule: null },
      { kind: 'terminator', name: 'Twilight', population: 100, completedCapacity: 1000,
        reservedBeds: 0, completedModules: 1, construction: 'Waiting', operation: 'Self-contained' },
      { kind: 'outpost', name: 'Lab', staff: 100, researchStatus: 'Active',
        discoveryStatus: 'Recorded', importStatus: 'Supplied' },
    ];
    for (const detail of special) {
      const { host } = render({ ...detail, regionScale: region.regionScale });
      expect(host.querySelector('.colonization-preparation__scale')).toBeNull();
      expect(host.textContent).not.toContain('Region size');
      expect(host.textContent).not.toContain('estimated settlement scale');
      expect(host.textContent).not.toContain('Preparation sample');
    }
  });
});