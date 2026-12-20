import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { ColonizationMarkerLayerComponent } from '@app/features/orrery/colonization-marker-layer.component';
import type { ColonizationMarkerKind,
  ColonizationMarkerView } from '@app/features/orrery/orrery-colonization-marker.model';

describe('Venus hybrid marker interaction', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [ColonizationUiStateService] });
    TestBed.inject(ColonizationUiStateService).activate('venus');
  });

  it('renders color-independent marker families for every hybrid settlement form', () => {
    const fixture = TestBed.createComponent(ColonizationMarkerLayerComponent);
    const surface = { ...marker('surface', 'settlement'),
      roleIcons: ['agriculture', 'city'] as const };
    fixture.componentRef.setInput('markers', [
      marker('cloud', 'cloud-settlement'), surface,
      marker('marine', 'marine-city'), marker('terminator', 'terminator-city'),
    ]);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.colonization-markers__marker--cloud-settlement')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__marker--settlement')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__marker--marine-city')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__marker--terminator-city')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__core--cloud')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__core--marine')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__core--terminator')).toBeTruthy();
    expect(host.querySelectorAll('.colonization-markers__marker--settlement .colonization-markers__role-icon'))
      .toHaveLength(2);
    expect(host.querySelector('.colonization-markers__role-icon--agriculture')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__role-icon--city')).toBeTruthy();
    expect(host.querySelector('.colonization-markers__marker--settlement .colonization-markers__core--cloud'))
      .toBeNull();
    expect([...host.querySelectorAll('button')].every((button) => button.hasAttribute('aria-label')))
      .toBe(true);
  });

  it('selects occupied Venus regions as cities instead of changing another cloud destination', () => {
    const ui = TestBed.inject(ColonizationUiStateService);
    const fixture = TestBed.createComponent(ColonizationMarkerLayerComponent);
    fixture.componentRef.setInput('markers', [marker('cloud', 'cloud-settlement'),
      marker('marine', 'marine-city'), { regionId: 'empty-region', label: 'Destination',
        ariaLabel: 'Destination', kind: 'candidate', xPercent: 60, yPercent: 40,
        selected: false, populationScale: 1, roleIcons: [], stage: null,
        projectionOverlay: null } satisfies ColonizationMarkerView]);
    fixture.detectChanges();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button');
    buttons[0]?.click();
    buttons[1]?.click();
    expect(ui.selectedSettlementId()).toBe('marine');
    expect(ui.selectedRegionId()).toBeNull();
    buttons[0]?.click();
    buttons[2]?.click();
    expect(ui.selectedSettlementId()).toBe('cloud');
    expect(ui.selectedRegionId()).toBe('empty-region');
  });

  it('uses the same globe-region selection for a cloud destination and marker click', () => {
    const ui = TestBed.inject(ColonizationUiStateService);
    ui.selectSettlement('venus', 'cloud');
    ui.selectProjectionPhase('old-phase');
    ui.selectGlobeRegion('venus', 'first-region');
    expect(ui.selectedSettlementId()).toBe('cloud');
    expect(ui.selectedRegionId()).toBe('first-region');
    expect(ui.selectedProjectionPhaseId()).toBeNull();

    ui.activate('mars');
    ui.selectGlobeRegion('mars', 'mars-region');
    expect(ui.selectedSettlementId()).toBeNull();
    expect(ui.selectedRegionId()).toBe('mars-region');
    ui.selectGlobeRegion('venus', 'wrong-planet');
    expect(ui.selectedRegionId()).toBe('mars-region');
  });
});

function marker(id: string, kind: Extract<ColonizationMarkerKind,
  'cloud-settlement' | 'settlement' | 'marine-city' | 'terminator-city'>): ColonizationMarkerView {
  return { regionId: kind === 'settlement' || kind === 'marine-city' ? id : null,
    settlementId: id, label: id, ariaLabel: `${id}, ${kind}. Select settlement.`, kind,
    xPercent: 50, yPercent: 50, selected: false, populationScale: 1, roleIcons: [], stage: null,
    projectionOverlay: null };
}
