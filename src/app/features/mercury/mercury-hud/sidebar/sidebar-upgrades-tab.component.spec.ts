import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryUpgradeService } from '@app/core/systems/mercury-upgrade.service';
import upgrades from '../../../../../../public/data/mercury-upgrades.json';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';
import { MercurySidebarUpgradesTabComponent } from './sidebar-upgrades-tab.component';

describe('Mercury upgrade upkeep presentation', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('shows authored overdrive tiers without annual penalty tooltips', () => {
    TestBed.configureTestingModule({
      imports: [MercurySidebarUpgradesTabComponent],
      providers: [
        { provide: DataService, useValue: {
          getAllMercuryUpgrades: () => [],
          getAllMercuryOverdriveTiers: () => upgrades.overdrive.tiers,
        } },
        { provide: GameStateService, useValue: {
          completedTechs: signal(['overdrive']),
          mercuryPurchasedUpgrades: signal([]),
          mercuryOverdriveTier: signal(2),
        } },
        { provide: MercuryUpgradeService, useValue: { setOverdriveTier: vi.fn() } },
        { provide: MercurySidebarLogicService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(MercurySidebarUpgradesTabComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    for (const tier of upgrades.overdrive.tiers) {
      expect(element.textContent).toContain(tier.label);
      expect(tier).not.toHaveProperty('penaltyPerYear');
    }
    expect(element.querySelector('[title*="Penalty"]')).toBeNull();
    expect(element.textContent).not.toContain('/yr');
  });
});
