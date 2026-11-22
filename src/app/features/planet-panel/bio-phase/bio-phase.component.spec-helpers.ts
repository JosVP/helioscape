import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { BioPhaseComponent } from './bio-phase.component';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { BioPhaseService } from '@app/core/systems/bio-phase.service';
import type { PlanetBioState, BioPhaseState, BioPhaseDef } from '@app/core/models';

function makePhaseDef(overrides: Partial<BioPhaseDef> = {}): BioPhaseDef {
  return {
    id: 'mars-bio-1', displayName: 'Pioneer Microbes', nominalDurationYears: 20,
    actions: ['seed_cyanobacteria', 'add_perchlorate_reducers', 'deploy_iron_oxidisers'],
    requiresComponents: [], completeCeId: 'ce_mars_bio_1_complete', ...overrides,
  };
}

export function makePhaseState(overrides: Partial<BioPhaseState> = {}): BioPhaseState {
  return { status: 'locked', actionsTaken: [], progressYears: 0, durationYears: 20,
    startedYear: 0, completedYear: 0, ...overrides };
}

export function makePlanetBio(phases: BioPhaseState[]): PlanetBioState {
  return { currentPhaseIndex: 0, phases, odnBuilt: false, bioreactorBatchesActive: 0,
    precipitationEnginesBuilt: 0, atmosphericCatalystShipsBuilt: 0,
    requestsSent: [], discoveredOrganisms: [] };
}

export const MARS_DEFS: BioPhaseDef[] = [
  makePhaseDef({ id: 'mars-bio-1', displayName: 'Pioneer Microbes', nominalDurationYears: 20 }),
  makePhaseDef({ id: 'mars-bio-2', displayName: 'Chemolithotrophs & Fixers',
    nominalDurationYears: 25, canStartAtPreviousPercent: 0.5 }),
  makePhaseDef({ id: 'mars-bio-3', displayName: 'Early Plants & Aquatics',
    nominalDurationYears: 30, requiresComponents: ['bioreactor'],
    completeCeId: 'ce_mars_bio_3_complete' }),
  makePhaseDef({ id: 'mars-bio-4', displayName: 'Biosphere Stabilisation',
    nominalDurationYears: 35, requiresComponents: [], completeCeId: 'ce_mars_bio_4_complete' }),
];

export const bioPhasesSignal = signal<Record<string, PlanetBioState>>({});
export const gameYearSignal = signal(2050);
export const mockBioPhaseService = {
  isComposerAvailable: vi.fn(() => false),
  applyAction: vi.fn<(planetId: string, phaseIndex: number, actionId: string) => void>(),
  sendRequest: vi.fn<(planetId: string, requestId: string) => void>(),
};

export function setup(planetId = 'mars'): ComponentFixture<BioPhaseComponent> {
  TestBed.configureTestingModule({
    imports: [BioPhaseComponent],
    providers: [
      { provide: GameStateService, useValue: {
        bioPhases: bioPhasesSignal.asReadonly(), gameYear: gameYearSignal.asReadonly(),
      } },
      { provide: DataService, useValue: { getBioPhases: () => MARS_DEFS } },
      { provide: BioPhaseService, useValue: mockBioPhaseService },
    ],
  });
  const fixture = TestBed.createComponent(BioPhaseComponent);
  fixture.componentRef.setInput('planetId', planetId);
  fixture.detectChanges();
  return fixture;
}

export function resetBioPhaseTestState(): void {
  bioPhasesSignal.set({ mars: makePlanetBio([
    makePhaseState({ status: 'available' }),
    makePhaseState({ durationYears: 25 }),
    makePhaseState({ durationYears: 30 }),
    makePhaseState({ durationYears: 35 }),
  ]) });
  gameYearSignal.set(2050);
  mockBioPhaseService.isComposerAvailable.mockReset().mockReturnValue(false);
  mockBioPhaseService.applyAction.mockReset();
  mockBioPhaseService.sendRequest.mockReset();
  TestBed.resetTestingModule();
}