import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  earthFlagsSignal,
  makePlanetState,
  planetsSignal,
  resetPlanetPanelTestState,
  setup,
} from './planet-panel.component.spec-helpers';
import { TestBed } from '@angular/core/testing';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';

beforeEach(resetPlanetPanelTestState);
afterEach(() => vi.useRealTimers());

describe('PlanetPanelComponent', () => {
  it('does not have .is-open on the host when planetId is null', () => {
    expect((setup().nativeElement as HTMLElement).classList.contains('is-open')).toBe(false);
  });

  it('opens only after the selected planet finishes focusing', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList.contains('is-open')).toBe(false);
    expect(host.querySelector('app-radial-planet-label')).toBeNull();
    fixture.componentRef.setInput('contentVisible', true);
    fixture.detectChanges();
    expect(host.classList.contains('is-open')).toBe(true);
    expect(host.querySelector('app-radial-planet-label')).not.toBeNull();
  });

  it('shows the locked message without runtime planet state', () => {
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.planet-panel__locked')).not.toBeNull();
  });

  it('hides the locked message when runtime planet state exists', () => {
    planetsSignal.set({ mars: makePlanetState({ id: 'mars' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.planet-panel__locked')).toBeNull();
  });

  it('moves active project into the terraforming tab', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.planet-project')).toBeNull();
    fixture.componentInstance.selectTab('terraforming');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.planet-project')?.textContent)
      .toContain('Test project');
  });

  it('renders Colonization only for supported worlds without opening the programme modal', () => {
    planetsSignal.set({ mars: makePlanetState({ id: 'mars' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('.planet-panel__tabs [role="tab"]')).toHaveLength(4);
    expect(element.textContent).toContain('Colonization');
    expect(element.querySelector('app-terraforming-panel')).toBeNull();
  });

  it('enters Colonization mode through the shared typed UI state owner', () => {
    planetsSignal.set({ mars: makePlanetState({ id: 'mars' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    fixture.componentInstance.selectTab('colonization');
    TestBed.flushEffects();
    expect(TestBed.inject(ColonizationUiStateService).activePlanetId()).toBe('mars');
  });

  it('renders the same three dossier tabs for Earth', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement)
      .querySelectorAll('.planet-panel__tabs [role="tab"]')).toHaveLength(3);
  });

  it('shows only overview statistics and no habitability for a non-terraforming world', () => {
    planetsSignal.set({ jupiter: makePlanetState({ id: 'jupiter' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'jupiter');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.planet-panel__tabs')).toBeNull();
    expect(element.querySelector('.planet-panel__subtitle')?.textContent).toContain('Test world');
    expect(element.querySelector('.planet-panel__summary')?.textContent).toContain('Test dossier');
    expect(element.querySelector('.planet-overview__habitability')).toBeNull();
    expect(element.querySelector('.planet-overview__statistics')?.textContent)
      .toContain('Planetary statistics');
    expect(element.querySelector('.planet-overview__statistics')?.textContent).toContain('1.00g');
    expect(element.querySelector('.planet-overview__statistics')?.textContent)
      .not.toContain('Population');
  });

  it('shows logistics statuses and hides telemetry on Logistics', () => {
    planetsSignal.set({ mars: makePlanetState({ id: 'mars' }) });
    earthFlagsSignal.set({ 'terraforming_infrastructure:mars:skyhook': true });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    fixture.componentInstance.selectTab('logistics');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('app-planet-telemetry')).toBeNull();
    expect(element.querySelector('.planet-logistics')?.textContent).toContain('Skyhook');
    expect(element.querySelector('.planet-logistics')?.textContent).toContain('Operational');
    expect(element.querySelector('.planet-logistics')?.textContent).toContain('Not built');
  });

  it('opens terraforming controls in a modal for Venus', () => {
    planetsSignal.set({ venus: makePlanetState({ id: 'venus' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    fixture.componentInstance.openProgrammeModal();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-terraforming-panel')).not.toBeNull();
  });

  it('emits closed when close is clicked', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    const closedSpy = vi.fn();
    fixture.componentInstance.closed.subscribe(closedSpy);
    (fixture.nativeElement.querySelector('.planet-panel__close') as HTMLButtonElement).click();
    expect(closedSpy).toHaveBeenCalledOnce();
  });

  it('does not use a timer-backed initial-load class', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.componentRef.setInput('contentVisible', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList.contains('initial-load')).toBe(false);
  });
});
