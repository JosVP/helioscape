import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { DataService } from '@app/core/services/data.service';
import { bioPhasesSignal, gameYearSignal, MARS_DEFS, makePhaseState, makePlanetBio,
  mockBioPhaseService, resetBioPhaseTestState, setup } from './bio-phase.component.spec-helpers';

beforeEach(resetBioPhaseTestState);

describe('BioPhaseComponent', () => {
  it('returns empty array when no bio state exists for the planet', () => {
    bioPhasesSignal.set({});
    const fixture = setup();
    expect(fixture.componentInstance.phaseVMs()).toHaveLength(0);
  });

  it('renders four VM entries for Mars', () => {
    const fixture = setup();
    expect(fixture.componentInstance.phaseVMs()).toHaveLength(4);
  });

  it('phase 0 VM has status available', () => {
    const fixture = setup();
    const vm = fixture.componentInstance.phaseVMs()[0];
    expect(vm.state.status).toBe('available');
  });

  it('LOCKED phase with bioreactor requirement shows unmet requirement', () => {
    TestBed.overrideProvider(DataService, { useValue: { getBioPhases: () => MARS_DEFS.map((def) =>
      def.id === 'mars-bio-3' ? { ...def, componentExplanations: {
        bioreactor: 'The orbital bioreactor produces protected seed packages at planetary scale.',
      } } : def) } });
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({ status: 'complete', completedYear: 2060 }),
        makePhaseState({ status: 'complete', completedYear: 2085 }),
        makePhaseState({ status: 'locked', durationYears: 30 }),
        makePhaseState({ status: 'locked', durationYears: 35 }),
      ]),
    });
    const fixture = setup();
    const vm = fixture.componentInstance.phaseVMs()[2];
    expect(vm.unmetRequirements.some((r) => r.includes('Bioreactor'))).toBe(true);
    expect(vm.metRequirements.some((r) => r.includes('Bioreactor'))).toBe(false);
    expect(vm.unmetRequirements[0]).toContain('protected seed packages at planetary scale');
  });

  it('LOCKED phase with bioreactor built shows met requirement', () => {
    bioPhasesSignal.set({
      mars: {
        ...makePlanetBio([
          makePhaseState({ status: 'complete', completedYear: 2060 }),
          makePhaseState({ status: 'complete', completedYear: 2085 }),
          makePhaseState({ status: 'locked', durationYears: 30 }),
          makePhaseState({ status: 'locked', durationYears: 35 }),
        ]),
        bioreactorBatchesActive: 1,
      },
    });
    const fixture = setup();
    const vm = fixture.componentInstance.phaseVMs()[2];
    expect(vm.metRequirements.some((r) => r.toLowerCase().includes('bioreactor'))).toBe(true);
    expect(vm.unmetRequirements.some((r) => r.toLowerCase().includes('bioreactor'))).toBe(false);
  });

  it('AVAILABLE phase lists all def actions as remainingActions', () => {
    const fixture = setup();
    const vm = fixture.componentInstance.phaseVMs()[0];
    expect(vm.remainingActions).toEqual(MARS_DEFS[0].actions);
  });

  it('clicking an action button calls bioPhaseService.applyAction with correct args', () => {
    const fixture = setup();
    const el: HTMLElement = fixture.nativeElement;
    const btn = el.querySelectorAll<HTMLButtonElement>('.bio-phases__action-btn')[0];
    btn.click();
    fixture.detectChanges();
    expect(mockBioPhaseService.applyAction).toHaveBeenCalledWith(
      'mars',
      0,
      MARS_DEFS[0].actions[0],
    );
  });

  it('progressPercent is correct for a running phase', () => {
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({ status: 'running', progressYears: 10, durationYears: 20 }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
      ]),
    });
    const fixture = setup();
    expect(fixture.componentInstance.phaseVMs()[0].progressPercent).toBe(50);
  });

  it('RUNNING: already-taken actions are excluded from remainingActions', () => {
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({
          status: 'running',
          progressYears: 5,
          durationYears: 20,
          actionsTaken: ['seed_cyanobacteria'],
        }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
      ]),
    });
    const fixture = setup();
    const vm = fixture.componentInstance.phaseVMs()[0];
    expect(vm.remainingActions).not.toContain('seed_cyanobacteria');
    expect(vm.remainingActions).toContain('add_perchlorate_reducers');
    expect(vm.remainingActions).toContain('deploy_iron_oxidisers');
  });

  it('RUNNING action buttons carry tooltip text', () => {
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({ status: 'running', progressYears: 2, durationYears: 20 }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
      ]),
    });
    const fixture = setup();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const btn = el.querySelector<HTMLButtonElement>('.bio-phases__action-btn');
    expect(btn?.title).toContain('~8%');
  });

  it('COMPLETE phase shows completedYear in VM', () => {
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({ status: 'complete', completedYear: 2070 }),
        makePhaseState({ status: 'available' }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
      ]),
    });
    const fixture = setup();
    expect(fixture.componentInstance.phaseVMs()[0].state.completedYear).toBe(2070);
  });

  it('COMPLETE card shows "Complete" status badge text', () => {
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({ status: 'complete', completedYear: 2070 }),
        makePhaseState({ status: 'available' }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
      ]),
    });
    const fixture = setup();
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const badge = el.querySelector<HTMLElement>('.bio-phases__status-badge--complete');
    expect(badge?.textContent?.trim()).toBe('Complete');
  });

  it('phaseVMs recomputes when gameYear signal changes', () => {
    bioPhasesSignal.set({
      mars: makePlanetBio([
        makePhaseState({ status: 'running', progressYears: 5, durationYears: 20 }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
        makePhaseState({ status: 'locked' }),
      ]),
    });
    const fixture = setup();
    const before = fixture.componentInstance.phaseVMs()[0].progressPercent;
    // Simulate a tick: update progressYears directly via signal mutation
    bioPhasesSignal.update((prev) => ({
      ...prev,
      mars: {
        ...prev['mars'],
        phases: [
          makePhaseState({ status: 'running', progressYears: 10, durationYears: 20 }),
          makePhaseState({ status: 'locked' }),
          makePhaseState({ status: 'locked' }),
          makePhaseState({ status: 'locked' }),
        ],
      },
    }));
    gameYearSignal.set(2051);
    fixture.detectChanges();
    const after = fixture.componentInstance.phaseVMs()[0].progressPercent;
    expect(after).toBeGreaterThan(before);
  });

  it('formatActionLabel converts snake_case to Title Case', () => {
    const fixture = setup();
    expect(fixture.componentInstance.formatActionLabel('seed_cyanobacteria')).toBe('Seed Cyanobacteria');
    expect(fixture.componentInstance.formatActionLabel('add_perchlorate_reducers')).toBe('Add Perchlorate Reducers');
  });
});
