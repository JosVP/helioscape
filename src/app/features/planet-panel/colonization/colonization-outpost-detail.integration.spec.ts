import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { ResearchOutpostConstructionProject, ResearchOutpostRecord } from '@app/core/models';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';

describe('research outpost detail', () => {
  it('shows tierless authored findings and persistent ongoing research for a selected outpost', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const catalog = data.getColonizationContractDefinitions().outpostSites
      ?.find(item => item.planetId === 'mars');
    const site = catalog?.sites[0];
    if (!catalog || !site) throw new Error('Missing prepared Mars outpost detail');
    const establishedYear = game.gameYear() - 60;
    const project: ResearchOutpostConstructionProject = {
      kind: 'outpost_construction', id: 'detail-outpost-project', outpostId: 'detail-outpost',
      siteId: site.definition.id, name: site.displayName, planetId: 'mars',
      startedYear: establishedYear - site.project.commissioning.durationYears,
      requiredComponentId: site.componentId, completedComponentIds: [site.componentId],
      completedYear: establishedYear,
    };
    const outpost: ResearchOutpostRecord = {
      kind: 'outpost', id: project.outpostId, name: project.name, planetId: 'mars',
      population: 100, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
      siteId: site.definition.id, establishedYear,
      findings: site.findings.map(finding => ({
        id: finding.id, cultureEventId: finding.cultureEventId,
        dueYear: establishedYear + finding.yearsAfterCommissioning, completedYear: null,
      })),
    };
    const current = game.colonization();
    game.setColonizationState({
      ...current,
      mars: {
        ...current.mars,
        researchOutposts: { [outpost.id]: outpost },
        researchOutpostProjects: { [project.id]: project },
      },
    });
    const fixture = mountColonizationPanel('mars');
    TestBed.inject(ColonizationUiStateService).selectSettlement('mars', outpost.id);
    fixture.detectChanges();

    expect(fixture.componentInstance.state.outpost()?.id).toBe(outpost.id);
    expect(fixture.componentInstance.state.settlement()).toBeNull();
    const detail = fixture.componentInstance.state.detailRead();
    expect(detail.kind).toBe('prototype-outpost');
    if (detail.kind !== 'prototype-outpost') throw new Error('Expected prepared outpost detail');
    expect(detail.outpost.purpose).toBe('poc');
    expect(detail.outpost.notice).toBe(catalog.notice);
    expect(fixture.nativeElement.textContent).toContain('Ongoing research');
    expect(fixture.nativeElement.textContent).toContain('100');
    expect(fixture.nativeElement.textContent).toContain(catalog.notice);
    expect(fixture.nativeElement.textContent).toContain('Authored findings');
  });
});
