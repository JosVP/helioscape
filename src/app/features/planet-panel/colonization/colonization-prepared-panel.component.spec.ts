import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ColonizationPreparedPanelComponent } from './colonization-prepared-panel.component';
import { preparation } from './colonization-preparation.spec-helpers';

describe('approved-only starting-region guidance', () => {
  it('shows no invented or unapproved suggestions and never selects a region on mount or replacement', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationPreparedPanelComponent);
    const select = vi.fn();
    fixture.componentInstance.regionSelected.subscribe(select);
    fixture.componentRef.setInput('model', preparation());
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('We choose our first settlement region');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Suggested starting regions');
    expect(select).not.toHaveBeenCalled();
  });
  it('explicit selection emits the same region ID even when blocked, and dismissal survives ticks', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationPreparedPanelComponent);
    const select = vi.fn();
    fixture.componentInstance.regionSelected.subscribe(select);
    const model = { ...preparation(), suggestionsApproved: true, suggestions: [{ name: 'Elysium',
      metadata: { mapId: 'approved-map', planetId: 'mars' as const, regionId: 'mars_elysium',
        reason: 'Authored mineral potential with low fertility', order: 0 },
      eligibility: { isEligible: false, reason: 'Funding not active' } }] };
    fixture.componentRef.setInput('model', model);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(select).not.toHaveBeenCalled();
    host.querySelector<HTMLButtonElement>('li button')?.dispatchEvent(new MouseEvent('mouseover'));
    expect(select).not.toHaveBeenCalled();
    host.querySelector<HTMLButtonElement>('li button')?.click();
    expect(select).toHaveBeenCalledExactlyOnceWith('mars_elysium');
    expect(host.textContent).toContain('Blocked: Funding not active');
    const hide = [...host.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'Hide suggestions');
    hide?.click();
    fixture.detectChanges();
    fixture.componentRef.setInput('model', { ...model });
    fixture.detectChanges();
    expect(host.textContent).not.toContain('Suggested starting regions');
    expect(select).toHaveBeenCalledTimes(1);
  });
  it('uses cloud-site guidance, not surface suggestions, in a cloud-only opening', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationPreparedPanelComponent);
    fixture.componentRef.setInput('model', { ...preparation(), firstRegionContext: 'cloud' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('We choose an atmospheric site');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Suggested starting regions');
  });
});