import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ColonizationPreparedDetailComponent } from './colonization-prepared-detail.component';
import { preparedRegion, focuses } from './colonization-preparation.spec-helpers';
import { economyRow } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';

describe('prepared detail discriminants', () => {
  it('inspects unreachable regions and preserves numerical forecast when illustration is hidden', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationPreparedDetailComponent);
    fixture.componentRef.setInput('detail', preparedRegion());
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Outside supplied two-step reach');
    expect(host.querySelector('img')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();
    expect(host.querySelector('img')).toBeNull();
    expect(host.textContent).toContain('Forecast · Future biome');
    fixture.componentRef.setInput('detail', { ...preparedRegion(), name: 'Replaced on tick' });
    fixture.detectChanges();
    expect(host.querySelector('img')).toBeNull();
    expect(host.textContent).toContain('Current eligibility does not change');
  });
  it('shows Terminator capacity/modules, never ordinary tiers or role controls', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationPreparedDetailComponent);
    fixture.componentRef.setInput('detail', { kind: 'terminator', id: 't', name: 'Twilight', population: 100,
      completedCapacity: 10_000, reservedBeds: 200, completedModules: 1,
      construction: 'Awaiting delivered module', operation: 'Self-contained' });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Completed capacity');
    expect(host.textContent).not.toContain('Tier:');
    expect(host.querySelector<HTMLButtonElement>('button')?.disabled).toBe(true);
  });
  it('suppresses underwater secondary roles even if incoherent supplied assignment exists', () => {
    TestBed.resetTestingModule();
    const row = economyRow('city');
    const fixture = TestBed.createComponent(ColonizationPreparedDetailComponent);
    fixture.componentRef.setInput('focuses', focuses);
    fixture.componentRef.setInput('detail', { kind: 'settlement', settlement: { ...row.settlement,
      environment: 'underwater', secondaryFocus: { focus: 'agriculture', assignedPopulation: 1,
        activationPrimaryPopulation: 2, splitRemainder: 0 } }, locationName: 'Safe water', current: row.characteristics,
      regionScale: { ...preparedRegion().regionScale,
        regionSize: populationRegionSize(1, row.settlement.planetId, row.regionSize.read.regionId) },
      forecast: null, production: { status: 'approval_required', reason: 'economy_tuning' },
      nextPopulationThreshold: null, growthPercent: null, secondaryRule: 'Ordinary rule' });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Single focus underwater');
    expect(host.textContent).not.toContain('Secondary focus:');
    expect(host.querySelector('details')).toBeNull();
    expect(host.textContent).not.toContain('assignedPopulation');
  });
  it('shows outpost discovery/import status without ordinary economics', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationPreparedDetailComponent);
    fixture.componentRef.setInput('detail', { kind: 'outpost', id: 'o', name: 'Observatory', staff: 100,
      researchStatus: 'Research active', discoveryStatus: 'Main finding recorded', importStatus: 'Implicit supplies' });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Research active');
    expect(host.textContent).toContain('Main finding recorded');
    expect(host.textContent).not.toContain('Primary focus');
  });
});