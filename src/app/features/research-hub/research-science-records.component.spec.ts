import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { signal } from '@angular/core';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { ResearchScienceRecordsComponent } from './research-science-records.component';
import { researchTestData } from '@app/core/testing/research-test-data';
import { TechTreeService } from '@app/core/systems/tech-tree.service';

describe('ResearchScienceRecordsComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('does not invent an operational roster or findings without commissioned outposts', () => {
    const arc = researchTestData.getResearchArc('understanding_the_universe');
    if (!arc) throw new Error('Missing universe record');
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: { getAllResearchNodes: () => [], getAllResearchArcs: () => [arc],
        getColonizationContractDefinitions: () => ({ outpostSites: [] }) } },
      { provide: GameStateService, useValue: { completedTechs: signal([]), arcLog: signal({}),
        colonization: signal(currentSaveFixture().colonization), gameYear: signal(2050) } },
      { provide: TechTreeService, useValue: { getWorldMilestoneYear: () => undefined } },
    ] });
    const fixture = TestBed.createComponent(ResearchScienceRecordsComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.arcs()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('No science records yet');
    expect(fixture.nativeElement.textContent).not.toContain('Operational');
  });
});
