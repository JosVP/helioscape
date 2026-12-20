import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MercuryOverdriveTier, PlacedBuilding, ResourceStore } from '@app/core/models';
import type { MercuryBuilding } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { MercuryUpgradeService } from '@app/core/systems/mercury-upgrade.service';
import { BuildingInfoComponent } from './building-info.component';

const zero: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
const tier: MercuryOverdriveTier = {
  tier: 1, label: 'Tier 1: +25% output',
  cost: { commonOre: 20, rareMetals: 10, polarVolatiles: 0 },
  coveragePercent: 25, coverageMilestoneId: 'dyson_25_percent', outputMultiplier: 1.25,
};
const factory: MercuryBuilding = {
  id: 'factory', displayName: 'Panel Factory', description: 'Builds Dyson panels.',
  category: 'buildings', cost: zero, energyDrawGw: 0, buildTimeYears: 1,
  repeatable: true, maxInstances: null, unlockCondition: null, placementRule: 'flat', effects: [],
};
const placed: PlacedBuilding = {
  id: 'factory-1', buildingId: 'factory', col: 0, row: 0, paidCost: zero,
  status: 'operational', buildProgressYears: 1, totalBuildYears: 1,
};

afterEach(() => TestBed.resetTestingModule());

function render(
  evaluation: { status: 'ready'; tier: MercuryOverdriveTier }
    | { status: 'rejected'; reason: 'coverage_required'; tier: MercuryOverdriveTier },
) {
  const purchase = vi.fn(() => true);
  TestBed.configureTestingModule({ imports: [BuildingInfoComponent], providers: [
    { provide: DataService, useValue: {
      getMercuryBuilding: () => factory,
      getMercuryOverdriveTier: () => undefined,
      getMercuryMiningLocation: () => undefined,
    } },
    { provide: GameStateService, useValue: {
      mercuryBuildings: signal([placed]),
      mercuryMiners: signal({ poolCount: 0, assignments: {} }),
      mercuryBuildingOverdriveTiers: signal({}),
      completedTechs: signal(['overdrive']),
    } },
    { provide: MercuryBuildService, useValue: { assignMiner: vi.fn(), unassignMiner: vi.fn() } },
    { provide: MercuryUpgradeService, useValue: {
      evaluateBuildingOverdrivePurchase: () => evaluation,
      purchaseBuildingOverdrive: purchase,
    } },
  ] });
  const fixture = TestBed.createComponent(BuildingInfoComponent);
  fixture.componentRef.setInput('buildingId', 'factory');
  fixture.componentRef.setInput('placedId', placed.id);
  fixture.detectChanges();
  return { fixture, purchase };
}

describe('BuildingInfoComponent overdrive controls', () => {
  it('shows the next tier cost and installs the retrofit for this building', () => {
    const { fixture, purchase } = render({ status: 'ready', tier });
    const button = fixture.nativeElement.querySelector(
      '.building-info__btn--overdrive',
    ) as HTMLButtonElement;

    expect(fixture.nativeElement.textContent).toContain('20 common ore');
    expect(button.disabled).toBe(false);
    button.click();
    expect(purchase).toHaveBeenCalledExactlyOnceWith(placed.id);
  });

  it('shows the Dyson milestone blocker and disables purchase', () => {
    const { fixture } = render({ status: 'rejected', reason: 'coverage_required', tier });
    const button = fixture.nativeElement.querySelector(
      '.building-info__btn--overdrive',
    ) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Requires 25% Dyson coverage.');
  });
});
