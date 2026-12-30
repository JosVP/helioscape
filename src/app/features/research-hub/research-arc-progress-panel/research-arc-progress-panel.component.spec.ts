import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ResearchArcProgressPanelComponent } from './research-arc-progress-panel.component';
import { buildResearchArcPanelViews } from '../research-arc-panel.presenter';
import { researchTestData } from '@app/core/testing/research-test-data';

describe('ResearchArcProgressPanelComponent', () => {
  it('shows ongoing operational records without a completion bar', () => {
    const arc = researchTestData.getResearchArc('understanding_the_universe');
    if (!arc) throw new Error('Missing universe record');
    const views = buildResearchArcPanelViews({ arcs: [arc], completedTechs: [], arcLog: {}, milestoneYears: new Map(),
      outposts: [{ id: 'station', name: 'Patient station', planetLabel: 'Jupiter', siteLabel: 'Orbit', staff: 100,
        establishedYear: 2040, operatingYears: 70, purpose: 'poc', notice: 'Mock science content.',
        findings: [{ id: 'finding', title: 'Cloud survey', dueYear: 2100, completedYear: 2100 }] }] });
    const fixture = TestBed.createComponent(ResearchArcProgressPanelComponent);
    fixture.componentRef.setInput('arcs', views);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Operational');
    expect(fixture.nativeElement.textContent).toContain('Ongoing');
    expect(fixture.nativeElement.textContent).toContain('Recorded year 2100');
    expect(fixture.nativeElement.textContent).toContain('POC data: Mock science content.');
    expect(fixture.nativeElement.querySelector('[role="progressbar"]')).toBeNull();
    TestBed.resetTestingModule();
  });

  it('retains authored finite progress and conclusion', () => {
    const views = buildResearchArcPanelViews({ arcs: [{ id: 'finite', displayName: 'Finite survey',
      type: 'closed', progressMode: 'finite', description: 'A defined survey.', nodeIds: ['node'],
      totalFindings: 1, knownFindings: [{ id: 'finding', title: 'Result', requirement: 'node:node' }] }],
    completedTechs: ['node'], milestoneYears: new Map(), arcLog: { finite: [
      { arcId: 'finite', findingId: 'finding', title: 'Result', summary: 'Survey', year: 2040 },
    ] } });
    const fixture = TestBed.createComponent(ResearchArcProgressPanelComponent);
    fixture.componentRef.setInput('arcs', views);
    fixture.detectChanges();
    expect(views[0].isComplete).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('100');
    TestBed.resetTestingModule();
  });
});