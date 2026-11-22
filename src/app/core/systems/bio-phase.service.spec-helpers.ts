import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import type {
  BioPhaseEvent,
  BioPhaseState,
  PlanetBioComposerState,
  PlanetBioState,
} from '@app/core/models';
import type { BioPhaseDef } from '@app/core/services/data.service';

export function makePhaseDef(overrides: Partial<BioPhaseDef> = {}): BioPhaseDef {
  return {
    id: 'mars-bio-1',
    displayName: 'Pioneer Microbes',
    nominalDurationYears: 20,
    actions: ['seed_cyanobacteria', 'add_perchlorate_reducers'],
    requiresComponents: [],
    completeCeId: 'ce_mars_bio_1_complete',
    ...overrides,
  };
}

export function makePhaseState(overrides: Partial<BioPhaseState> = {}): BioPhaseState {
  return {
    status: 'locked',
    actionsTaken: [],
    progressYears: 0,
    durationYears: 20,
    startedYear: 0,
    completedYear: 0,
    ...overrides,
  };
}

export function makePlanetBioState(phases: BioPhaseState[], overrides: Partial<PlanetBioState> = {}): PlanetBioState {
  return {
    currentPhaseIndex: 0,
    phases,
    odnBuilt: false,
    bioreactorBatchesActive: 0,
    precipitationEnginesBuilt: 0,
    atmosphericCatalystShipsBuilt: 0,
    requestsSent: [],
    discoveredOrganisms: [],
    ...overrides,
  };
}

export function makeGameStateFake(opts: {
  bioPhases?: Record<string, PlanetBioState>;
  gameYear?: number;
  completedTechs?: string[];
} = {}) {
  const bioPhasesSignal = signal<Record<string, PlanetBioState>>(opts.bioPhases ?? {});
  const gameYearSig = signal<number>(opts.gameYear ?? 2033);
  const completedTechs = signal<string[]>(opts.completedTechs ?? []);
  const composer = signal<Record<string, PlanetBioComposerState>>({});
  const setBioComposerState = vi.fn((state: Record<string, PlanetBioComposerState>) => composer.set(state));

  return {
    bioComposer: composer.asReadonly(),
    assignOrganismToSlot: vi.fn(),
    commitBioComposition: vi.fn(),
    updateBioComposerProgress: vi.fn(),
    bioPhases: bioPhasesSignal.asReadonly(),
    gameYear: gameYearSig.asReadonly(),
    timelineRevision: signal(0).asReadonly(),
    timelineOriginYear: signal(opts.gameYear ?? 2033).asReadonly(),
    completedTechs: completedTechs.asReadonly(),
    _setBioPhases: (value: Record<string, PlanetBioState>) => bioPhasesSignal.set(value),
    _advanceYear: () => gameYearSig.update((year) => year + 1),
    setBioPhases: vi.fn((phases: Record<string, PlanetBioState>) => bioPhasesSignal.set(phases)),
    _setBioComposer: setBioComposerState,
    setBioComposer: vi.fn(function (
      this: { _setBioComposer: typeof setBioComposerState },
      state: Record<string, PlanetBioComposerState>,
    ): void {
      this._setBioComposer(state);
    }),
    updateBioPhase: vi.fn((planetId: string, phaseIndex: number, update: Partial<BioPhaseState>) => {
      bioPhasesSignal.update((all) => {
        const planet = all[planetId];
        if (!planet) return all;
        const phases = [...planet.phases];
        phases[phaseIndex] = { ...phases[phaseIndex], ...update } as BioPhaseState;
        return { ...all, [planetId]: { ...planet, phases } };
      });
    }),
    addBioRequest: vi.fn((planetId: string, requestId: string) => {
      bioPhasesSignal.update((all) => {
        const planet = all[planetId];
        if (!planet || planet.requestsSent.includes(requestId)) return all;
        return { ...all, [planetId]: { ...planet, requestsSent: [...planet.requestsSent, requestId] } };
      });
    }),
    updatePlanetEnvironment: vi.fn(),
    unlockTech: vi.fn((techId: string) => {
      completedTechs.update((techs) => (techs.includes(techId) ? techs : [...techs, techId]));
    }),
  };
}

export function makeDataFake(defs: Record<string, BioPhaseDef[]> = {}) {
  return {
    getBioPhases: vi.fn((planetId: string) => defs[planetId] ?? []),
    getBioComposerConfig: vi.fn(() => undefined),
  };
}

export function makeEventBusFake(): {
  bioPhaseAvailable$: Subject<BioPhaseEvent>;
  bioPhaseStarted$: Subject<BioPhaseEvent>;
  bioPhaseCompleted$: Subject<BioPhaseEvent>;
} {
  return {
    bioPhaseAvailable$: new Subject<BioPhaseEvent>(),
    bioPhaseStarted$: new Subject<BioPhaseEvent>(),
    bioPhaseCompleted$: new Subject<BioPhaseEvent>(),
  };
}
