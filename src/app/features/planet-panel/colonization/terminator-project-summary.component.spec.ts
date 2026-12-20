// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerminatorCommissionService } from '@app/core/systems/colonization/terminator-commission.service';
import { createTerminatorCityTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { configureColonizationTest } from './colonization-panel.spec-helpers';
import { TerminatorProjectSummaryComponent } from './terminator-project-summary.component';

describe('TerminatorProjectSummaryComponent', () => {
  it('shows the construction cost and submits a named project only on request', async () => {
    configureColonizationTest('venus');
    await TestBed.compileComponents();
    const start = vi.spyOn(TestBed.inject(TerminatorCommissionService), 'start').mockReturnValue(true);
    const fixture = TestBed.createComponent(TerminatorProjectSummaryComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.textContent).toContain('We pay');
    const button = host.querySelector('button');
    const input = host.querySelector('input');
    if (!button || !input) throw new Error('Expected construction form');
    expect(button.disabled).toBe(true);
    input.value = '  Twilight  ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    button.click();
    expect(start).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledWith(expect.any(String), expect.any(String), 'Twilight');
    expect(fixture.componentInstance.status()).toContain('funded construction');
  });

  it('reports a rejected construction request without claiming success', async () => {
    configureColonizationTest('venus');
    await TestBed.compileComponents();
    vi.spyOn(TestBed.inject(TerminatorCommissionService), 'start').mockReturnValue(false);
    const fixture = TestBed.createComponent(TerminatorProjectSummaryComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.componentInstance.name.set('Twilight');
    fixture.detectChanges();
    fixture.componentInstance.start();
    expect(fixture.componentInstance.status()).toContain('cannot start construction');
  });

  it('shows live capacity and typed delivery progress without treating it as an ordinary tier', async () => {
    configureColonizationTest('venus');
    await TestBed.compileComponents();
    const game = TestBed.inject(GameStateService);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected prepared Terminator definition');
    const firstPackage = definition.basePackages[0];
    if (!firstPackage) throw new Error('Expected first Terminator base package');
    const city = createTerminatorCityTestRecord({ id: 'summary-city', routeId: definition.routeId });
    const project = {
      kind: 'terminator_commission' as const, id: 'summary-project', cityId: city.id,
      name: city.name, routeId: definition.routeId, startedYear: game.gameYear(),
      requiredComponentIds: definition.basePackages.map(item => item.componentId),
      completedComponentIds: [firstPackage.componentId], completedYear: null,
    };
    const current = game.colonization();
    game.setColonizationState({ ...current, venus: { ...current.venus,
      terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project },
    } });

    const fixture = TestBed.createComponent(TerminatorProjectSummaryComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();

    expect(fixture.componentInstance.capacity()).toBe(600_000);
    expect(fixture.nativeElement.textContent).toContain('Completed capacity');
    expect(fixture.nativeElement.textContent).toContain('600,000');
    expect(fixture.nativeElement.textContent).toContain('1 / 3 packages delivered');
    expect(fixture.nativeElement.textContent).toContain('provisional');
  });
});
