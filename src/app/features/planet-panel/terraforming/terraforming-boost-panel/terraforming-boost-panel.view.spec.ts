import { describe, expect, it } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { AlwaysAvailableOption } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { TerraformingBoostPanelComponent } from './terraforming-boost-panel.component';
import { getAlwaysAvailableLockedReason } from './terraforming-boost-panel.view';

const option: AlwaysAvailableOption = {
  id: 'future-action',
  name: 'Future action',
  description: 'Unavailable until its prerequisites are complete.',
  cost: {},
  effect: 'test',
  isRepeatable: false,
  isReversible: false,
  prerequisitePhaseIds: ['phase-two'],
  prerequisiteChoiceIds: ['dyson-redeploy'],
  prerequisiteCrossFlags: ['route-open'],
};

describe('getAlwaysAvailableLockedReason', () => {
  it('marks future always-available actions as not yet applicable', () => {
    expect(getAlwaysAvailableLockedReason(option, [], [], new Set())).not.toBeNull();
  });

  it('keeps the mirror option visible during a mission and hides it after impact', () => {
    const europa = signal({ impacted: false, missionAuthorised: true });
    const tf = signal({ venus: { activeAlwaysAvailableIds: [], completedPhaseIds: [],
      activeChoiceIds: [], crossPlanetFlagsSet: [], actionDeliveries: [] } });
    const mirrors = { ...option, id: 'venus_aa_daynight_mirrors', requiresUnspunVenus: true,
      prerequisitePhaseIds: [], prerequisiteChoiceIds: [], prerequisiteCrossFlags: [] };
    TestBed.configureTestingModule({
      imports: [TerraformingBoostPanelComponent],
      providers: [
        { provide: GameStateService, useValue: { terraforming: tf, europaState: europa } },
        { provide: DataService, useValue: { getTerraformingPlanet: () => ({ alwaysAvailable: [mirrors] }) } },
        { provide: TerraformingService, useValue: {
          getOptionBlockers: () => [], canAffordAlwaysAvailable: () => true,
        } },
      ],
    });
    const fixture = TestBed.createComponent(TerraformingBoostPanelComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    expect(fixture.componentInstance.alwaysAvailableVMs().map(vm => vm.option.id)).toEqual([mirrors.id]);
    europa.set({ impacted: true, missionAuthorised: true });
    expect(fixture.componentInstance.alwaysAvailableVMs()).toEqual([]);
  });

  it('makes the action applicable after every authored prerequisite', () => {
    expect(getAlwaysAvailableLockedReason(
      option,
      ['phase-two'],
      ['dyson-redeploy'],
      new Set(['route-open']),
      false,
    )).toBeNull();
  });

  it('hides slow-spin infrastructure after planetary spin-up', () => {
    const slowSpinOption = { ...option, requiresUnspunVenus: true };
    expect(getAlwaysAvailableLockedReason(
      slowSpinOption,
      ['phase-two'],
      ['dyson-redeploy'],
      new Set(['route-open']),
      true,
    )).not.toBeNull();
    expect(getAlwaysAvailableLockedReason(
      slowSpinOption,
      ['phase-two'],
      ['dyson-redeploy'],
      new Set(['route-open']),
      false,
    )).toBeNull();
  });
});
