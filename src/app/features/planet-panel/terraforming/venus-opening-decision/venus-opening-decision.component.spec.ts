import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { JovianExportSourceId, TerraformingData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import terraformingJson from '../../../../../../public/data/terraforming.json';
import { VenusOpeningDecisionComponent } from './venus-opening-decision.component';

const data = terraformingJson as TerraformingData;

describe('Venus opening decision', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('presents all paths without a default and confirms the selected moon', () => {
    const blockers = signal<readonly string[]>([]);
    const commit = vi.fn();
    TestBed.configureTestingModule({ imports: [VenusOpeningDecisionComponent], providers: [
      { provide: DataService, useValue: { getTerraformingPlanet: () => data.planets.venus } },
      { provide: TerraformingService, useValue: {
        getVenusOpeningBlockers: () => [],
        getMoonImpactBlockers: () => blockers(),
        getMoonImpactCost: (source: JovianExportSourceId) => ({
          commonOre: source === 'europa' ? 60 : source === 'callisto' ? 90 : 120,
          rareMetals: 100, polarVolatiles: 9,
        }),
        commitMoonImpact: commit, commitVenusOpeningDecision: vi.fn(),
      } },
    ] });
    const fixture = TestBed.createComponent(VenusOpeningDecisionComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(Array.from(element.querySelectorAll('h3'), heading => heading.textContent?.trim()))
      .toEqual(['Wild Venus', 'Europa Impact', 'Callisto Impact', 'Ganymede Impact']);
    expect(fixture.componentInstance.selectedMoon()).toBeNull();
    fixture.componentInstance.requestImpact('callisto');
    fixture.detectChanges();
    expect(element.querySelector('app-confirm-dialog')?.textContent).toContain('Callisto');
    expect(element.querySelector('app-confirm-dialog')?.textContent).toContain('90 common ore');
    expect(element.querySelector('app-confirm-dialog')?.textContent).toContain('Any possible life there will be lost.');
    expect(commit).not.toHaveBeenCalled();
    blockers.set(['Resources changed']);
    fixture.componentInstance.confirmImpact();
    expect(commit).not.toHaveBeenCalled();
    blockers.set([]);
    fixture.componentInstance.requestImpact('callisto');
    fixture.componentInstance.confirmImpact();
    expect(commit).toHaveBeenCalledExactlyOnceWith('callisto');
  });
});
