import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@angular/core';
import type { ColonizationPlanetDefinition, ResearchOutpostRecord } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { createInitialColonization } from '@app/core/services/game-state/colonization-state.reducer';
import { marsColonization, preparedColonizationContracts, venusColonization }
  from '@app/core/testing/colonization-test-data';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { PlanetResearchOutpostsComponent } from './planet-research-outposts.component';
import { quoteMercuryPayment } from '@app/core/models/mercury-payment';

const outerWorlds = ['jupiter', 'saturn', 'uranus', 'neptune'] as const;

describe('PlanetResearchOutpostsComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it.each(outerWorlds)('%s shows its POC contract and submits a funded project', planetId => {
    const catalog = preparedColonizationContracts.outpostSites?.find(item => item.planetId === planetId);
    const site = catalog?.sites[0];
    if (!catalog || !site || !catalog.destination) {
      throw new Error(`Missing prepared ${planetId} outpost POC fixture`);
    }
    const resources = signal({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    const startResearchOutpostCommission = vi.fn(() => true);
    const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
    TestBed.configureTestingModule({
      imports: [PlanetResearchOutpostsComponent],
      providers: [
        { provide: DataService, useValue: {
          getColonizationContractDefinitions: () => preparedColonizationContracts,
          getMercuryDestination: (id: string) =>
            preparedColonizationContracts.outpostSites?.find(item => item.destination?.id === id)?.destination,
        } },
        { provide: GameStateService, useValue: {
          quoteMercuryPayment,
          terraforming: signal({}).asReadonly(),
          completedMilestones: signal(['first_era_complete']).asReadonly(),
          completedTechs: signal(['earth_fusion_science', 'moon_closed_loop_life_support']).asReadonly(),
          colonization: signal(createInitialColonization(definitions, 2033)).asReadonly(),
          mercuryBuildQueue: signal([]).asReadonly(),
          mercuryComponentDeliveries: signal([]).asReadonly(),
          mercuryAvailableResources: resources.asReadonly(),
          gameYear: signal(2033).asReadonly(),
          startResearchOutpostCommission,
        } },
      ],
    });

    const fixture = TestBed.createComponent(PlanetResearchOutpostsComponent);
    fixture.componentRef.setInput('planetId', planetId);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent).toContain(catalog.notice);
    expect(host.textContent).toContain(`${catalog.destination.transitYears}-year POC estimate`);

    const button = host.querySelector('button');
    const name = host.querySelector('input');
    if (!button || !name) throw new Error(`Expected ${planetId} outpost controls`);
    expect(button.disabled).toBe(true);

    resources.set(site.project.commissioning.mercuryCost);
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    name.value = 'Jovian Relay One';
    name.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    button.click();
    fixture.detectChanges();

    expect(startResearchOutpostCommission).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'research_outpost_commission',
      funding: 'unfunded',
      planetId,
      siteId: site.definition.id,
      name: 'Jovian Relay One',
    }), quoteMercuryPayment(site.project.commissioning.mercuryCost));
    expect(host.textContent).toContain('Project funded. Mercury fabrication and delivery must finish');
  });

  it.each(outerWorlds)('shows a selected %s outpost as a tierless ongoing-science record', planetId => {
    const catalog = preparedColonizationContracts.outpostSites?.find(item => item.planetId === planetId);
    const site = catalog?.sites[0];
    if (!catalog || !site) throw new Error(`Missing prepared ${planetId} outpost POC fixture`);
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: `${planetId}-relay`, name: site.displayName, planetId,
      population: 100, siteId: site.definition.id, establishedYear: 2033,
      findings: site.findings.map(finding => ({
        id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: 2033 + finding.yearsAfterCommissioning, completedYear: null,
      })),
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
    const initial = createInitialColonization(definitions, 2033);
    const world = initial.outerWorldResearchOutposts[planetId];
    const colonization = signal({ ...initial, outerWorldResearchOutposts: {
      ...initial.outerWorldResearchOutposts,
      [planetId]: { ...world,
        researchOutposts: { [outpost.id]: outpost } },
    } });
    TestBed.configureTestingModule({
      imports: [PlanetResearchOutpostsComponent],
      providers: [
        { provide: DataService, useValue: {
          getColonizationContractDefinitions: () => preparedColonizationContracts,
          getMercuryDestination: (id: string) =>
            preparedColonizationContracts.outpostSites?.find(item => item.destination?.id === id)?.destination,
        } },
        { provide: GameStateService, useValue: {
          quoteMercuryPayment,
          terraforming: signal({}).asReadonly(),
          completedMilestones: signal(['first_era_complete']).asReadonly(),
          completedTechs: signal(['earth_fusion_science', 'moon_closed_loop_life_support']).asReadonly(),
          colonization: colonization.asReadonly(),
          mercuryBuildQueue: signal([]).asReadonly(),
          mercuryComponentDeliveries: signal([]).asReadonly(),
          mercuryAvailableResources: signal(site.project.commissioning.mercuryCost).asReadonly(),
          gameYear: signal(2033).asReadonly(),
          startResearchOutpostCommission: vi.fn(),
        } },
      ],
    });

    const fixture = TestBed.createComponent(PlanetResearchOutpostsComponent);
    fixture.componentRef.setInput('planetId', planetId);
    TestBed.inject(ColonizationUiStateService).selectOuterResearchOutpost(planetId, outpost.id);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(`${outpost.name} · ongoing science`);
    expect(text).toContain('Research continues independently of scheduled findings');
    expect(text).toContain(`Scheduled · year ${outpost.findings[0]?.dueYear}`);
    expect(text).toContain(catalog.notice);
  });
});
