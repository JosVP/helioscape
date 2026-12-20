// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { createCloudSettlementTestRecord, createTerminatorCityTestRecord }
  from '@app/core/testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { configureColonizationTest, findColonizationButton }
  from './colonization-panel.spec-helpers';
import { TerminatorRelocationComponent } from './terminator-relocation.component';

describe('TerminatorRelocationComponent', () => {
  it('shows remaining residents and final abort/confirm summary, then locks cancellation', async () => {
    configureColonizationTest('venus');
    await TestBed.compileComponents();
    const game = TestBed.inject(GameStateService);
    const definition = preparedColonizationContracts.terminator?.definition;
    if (!definition) throw new Error('Expected prepared Terminator definition');
    const year = game.gameYear();
    const city = createTerminatorCityTestRecord({ id: 'relocation-ui-city', name: 'Terminus',
      routeId: definition.routeId, commissionedYear: year, population: 600_000 });
    const destination = createCloudSettlementTestRecord({ id: 'relocation-ui-destination' });
    const componentIds = definition.basePackages.map(item => item.componentId);
    const project = { kind: 'terminator_commission' as const, id: 'relocation-ui-project',
      cityId: city.id, name: city.name, routeId: city.routeId, startedYear: year,
      requiredComponentIds: componentIds, completedComponentIds: componentIds, completedYear: year };
    const current = game.colonization();
    game.setColonizationState({ ...current, venus: { ...current.venus,
      settlements: { [destination.id]: destination },
      cloudSettlementOperatingStates: { [destination.id]: 'natural_buoyancy' },
      terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project },
    } });
    const fixture = TestBed.createComponent(TerminatorRelocationComponent);
    fixture.detectChanges();

    findColonizationButton(fixture.nativeElement, 'plan Terminator decommissioning').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('600,000 remain to allocate');
    findColonizationButton(fixture.nativeElement, 'add allocation').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('0 remain to allocate');
    expect(fixture.nativeElement.textContent).toContain('Abort entire draft');
    expect(fixture.nativeElement.textContent).toContain('Confirm and pay');

    findColonizationButton(fixture.nativeElement, 'confirm and pay').click();
    fixture.detectChanges();
    expect(game.colonization().venus.terminatorRelocation?.completedYear).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('cannot be cancelled');
    expect(fixture.nativeElement.textContent).not.toContain('Abort entire draft');
    expect(fixture.nativeElement.textContent).not.toContain('Confirm and pay');
  });
});
