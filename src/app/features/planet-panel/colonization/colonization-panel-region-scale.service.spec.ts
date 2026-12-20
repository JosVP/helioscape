import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { configureColonizationTest, mountColonizationPanel, seedSettlement } from './colonization-panel.spec-helpers';

describe('live panel region scale read', () => {
  it('shows a POC-labelled estimate for the selected ordinary region', () => {
    configureColonizationTest('mars');
    TestBed.inject(ColonizationUiStateService).selectRegion('mars', 'mars_elysium');
    const data = TestBed.inject(DataService);
    const regionSize = data.getColonizationMockRegionSize('mars', 'mars_elysium');
    if (!regionSize) throw new Error('Expected selected mock region size');
    vi.spyOn(data, 'getColonizationMockRegionSize').mockReturnValue({ ...regionSize, purpose: 'mock' });
    const fixture = mountColonizationPanel('mars');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toMatch(/Region size: (Small|Medium|Large)/);
    expect(text).toContain('Estimated settlement scale: approximately');
    expect(text).toContain('POC geography estimate—not production-authoritative; replace before release.');
    expect(text).toContain('Soft capacity, not a hard population limit');
  });

  it('does not infer ordinary scale from a cloud site', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    TestBed.inject(ColonizationUiStateService).selectSettlement('venus', city.id);
    const fixture = mountColonizationPanel('venus');
    expect(fixture.nativeElement.textContent).not.toContain('POC geography estimate');
  });
});
