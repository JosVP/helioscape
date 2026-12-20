import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BioComposerPlanetConfig, BioPhaseDef, Organism, PlanetData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { createInitialPlanets } from '@app/core/services/game-state/game-state.factory';
import { createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { BioPhaseService } from '@app/core/systems/bio-phase.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import bioJson from '../../../../public/data/bio-phases.json';
import organismJson from '../../../../public/data/bio-organisms.json';
import planetJson from '../../../../public/data/planets.json';
import { PlanetPanelComponent } from './planet-panel.component';
import { createInitialOuterResearchOutposts } from '@app/core/models/colonization-outpost-world';

const planets = planetJson as unknown as PlanetData[];
const definitions: Readonly<Record<string, BioPhaseDef[]>> = {
  mars: bioJson.mars as unknown as BioPhaseDef[],
  venus: bioJson.venus as unknown as BioPhaseDef[],
};
const configs = bioJson.composerConfig as unknown as Readonly<Record<string, BioComposerPlanetConfig>>;

// Only static catalog reads and physical conditions are fixtures. Production templates,
// GameStateService, BioPhaseService and both underlying bio systems remain real.
function setup(planetId = 'mars', seedBio = true) {
  TestBed.configureTestingModule({
    imports: [PlanetPanelComponent],
    providers: [{ provide: TerraformingService, useValue: {
      getConditions: () => ({ temperatureCelsius: 15, pressureAtm: 1,
        oceanCoveragePercent: 30, o2Percent: 21, co2Percent: 0.04 }),
    } }],
  });
  const data = TestBed.inject(DataService);
  vi.spyOn(data, 'getPlanet').mockImplementation(id => {
    const planet = planets.find(candidate => candidate.id === id);
    if (!planet) throw new Error(`Unknown fixture planet: ${id}`);
    return planet;
  });
  vi.spyOn(data, 'getMoonData').mockReturnValue(undefined);
  vi.spyOn(data, 'getBioPhases').mockImplementation(id => definitions[id] ?? []);
  vi.spyOn(data, 'getBioComposerConfig').mockImplementation(id => configs[id] ?? null);
  vi.spyOn(data, 'getAllOrganisms').mockReturnValue(organismJson as unknown as Organism[]);
  const state = TestBed.inject(GameStateService);
  const colonization = { mars: createColonizationPlanetTestState('mars'),
    venus: createColonizationPlanetTestState('venus'),
    earthSettlerPool: { availableSettlers: 0, allocations: [],
      firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
    outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
  state.hydrate({ ...state.serialise(), planets: createInitialPlanets(planets), colonization });
  const bio = TestBed.inject(BioPhaseService);
  if (seedBio) bio.initNewGame();
  const fixture = TestBed.createComponent(PlanetPanelComponent);
  fixture.componentRef.setInput('planetId', planetId);
  fixture.componentRef.setInput('contentVisible', true);
  fixture.detectChanges();
  const host: HTMLElement = fixture.nativeElement;
  const openTerraforming = (): void => {
    const tab = Array.from(host.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
      .find(button => button.textContent?.trim() === 'Terraforming');
    expect(tab).toBeDefined();
    tab?.click();
    fixture.detectChanges();
  };
  return { fixture, host, state, bio, openTerraforming };
}

beforeEach(() => TestBed.resetTestingModule());
afterEach(() => { vi.restoreAllMocks(); TestBed.resetTestingModule(); });

describe('Planet panel Biosphere production integration', () => {
  for (const planetId of ['mars', 'venus']) {
    it(`mounts ${planetId} Biosphere in Terraforming, retains four tabs and respects composer eligibility`, () => {
      const { fixture, host, state, bio, openTerraforming } = setup(planetId);
      const originalBio = state.bioPhases();
      const originalComposer = state.bioComposer();
      expect(host.querySelector('app-bio-phase')).toBeNull();
      openTerraforming();
      expect(host.querySelectorAll('[role="tab"]')).toHaveLength(4);
      expect(host.querySelector('.planet-panel__content app-bio-phase')).not.toBeNull();
      expect(host.querySelector('[aria-label="Biosphere"]')?.textContent).toContain('Biosphere');
      expect(host.querySelector('[aria-label="Biosphere"]')?.textContent).toContain('Previous phase');
      expect(host.querySelector('app-ecosystem-composer')).toBeNull();
      expect(host.textContent).toContain('We complete the early biological phases');
      expect(state.bioPhases()).toEqual(originalBio);
      expect(state.bioComposer()).toEqual(originalComposer);

      const prerequisite = definitions[planetId].findIndex(def => def.id === configs[planetId].prerequisitePhaseId);
      state.updateBioPhase(planetId, prerequisite, { status: 'complete', completedYear: state.gameYear() });
      fixture.detectChanges();
      expect(bio.isComposerAvailable(planetId)).toBe(true);
      expect(host.querySelectorAll('app-ecosystem-composer')).toHaveLength(1);
      expect(host.querySelector('.bio-phases__composer-section app-composer-conditions')).not.toBeNull();
      expect(host.querySelector('app-composer-slots li[role="button"]')).not.toBeNull();
      expect(host.querySelector('app-composer-palette')?.textContent).toContain('Cyanobacteria');
      expect(host.querySelector('.ecosystem-composer__commit-btn')?.textContent).toContain('Commit Composition');
      expect(state.bioComposer()[planetId].committed).toBe(false);

      state.updateBioPhase(planetId, prerequisite, { status: 'locked' });
      fixture.detectChanges();
      expect(host.querySelector('app-ecosystem-composer')).toBeNull();
    });

    it(`runs an available ${planetId} action through the real service and removes duplicate buttons`, () => {
      const { fixture, host, state, openTerraforming } = setup(planetId);
      openTerraforming();
      const action = definitions[planetId][0].actions[0];
      const button = host.querySelector<HTMLButtonElement>('[data-status="available"] .bio-phases__action-btn');
      expect(button).not.toBeNull();
      button?.click();
      fixture.detectChanges();
      const phase = state.bioPhases()[planetId].phases[0];
      expect(phase.status).toBe('running');
      expect(phase.startedYear).toBe(state.gameYear());
      expect(phase.actionsTaken).toEqual([action]);
      expect(host.querySelector('.bio-phases__actions-taken')?.textContent).toContain(button?.textContent?.trim());
      expect(Array.from(host.querySelectorAll('.bio-phases__action-btn'))
        .some(candidate => candidate.textContent === button?.textContent)).toBe(false);
      button?.click(); // A stale DOM event cannot apply the same action twice.
      expect(state.bioPhases()[planetId].phases[0].actionsTaken).toEqual([action]);
    });
  }

  it('assigns an organism through the mounted slot and palette without losing service receivers', () => {
    const { fixture, host, state, openTerraforming } = setup();
    state.updateBioPhase('mars', 1, { status: 'complete' });
    openTerraforming();
    host.querySelector<HTMLElement>('app-composer-slots [role="button"]')?.click();
    fixture.detectChanges();
    const organism = Array.from(host.querySelectorAll<HTMLElement>('app-composer-palette [role="button"]'))
      .find(card => card.getAttribute('aria-label')?.startsWith('Cyanobacteria'));
    expect(organism).toBeDefined();
    organism?.click();
    fixture.detectChanges();
    expect(state.bioComposer()['mars'].slots[0].assignedOrganismId).toBe('cyanobacteria');
    expect(host.querySelector('.composer-slots__organism-name')?.textContent).toContain('Cyanobacteria');
    expect(host.querySelector('.ecosystem-composer__stability-pct')?.textContent?.trim()).toBe('15%');
    expect(state.bioComposer()['mars'].committed).toBe(false);
  });

  it('explains absent bio state without seeding phases or unlocking a composer', () => {
    const { host, state, openTerraforming } = setup('mars', false);
    openTerraforming();
    expect(host.querySelector('[aria-label="Biosphere"]')?.textContent).toContain('Biological phases are not yet active');
    expect(host.querySelector('app-ecosystem-composer')).toBeNull();
    expect(state.bioPhases()).toEqual({});
    expect(state.bioComposer()).toEqual({});
  });

  it('omits Biosphere from the Earth dossier', () => {
    const { host, openTerraforming } = setup('earth');
    openTerraforming();
    expect(host.querySelectorAll('[role="tab"]')).toHaveLength(3);
    expect(host.querySelector('app-bio-phase')).toBeNull();
  });

  it('does not render already-taken actions in an available phase', () => {
    const { host, state, openTerraforming } = setup();
    state.updateBioPhase('mars', 0, { actionsTaken: [definitions['mars'][0].actions[0]] });
    openTerraforming();
    expect(host.querySelectorAll('[data-status="available"] .bio-phases__action-btn'))
      .toHaveLength(definitions['mars'][0].actions.length - 1);
  });
});