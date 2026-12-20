import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryUpgradeService } from '@app/core/systems/mercury-upgrade.service';
import { MercurySidebarLogicService } from './mercury-sidebar-logic.service';
import { MercurySidebarUpgradesTabComponent } from './sidebar-upgrades-tab.component';

describe('Mercury upgrade presentation', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('does not expose a global overdrive selector', () => {
    TestBed.configureTestingModule({
      imports: [MercurySidebarUpgradesTabComponent],
      providers: [
        { provide: DataService, useValue: {
          getAllMercuryUpgrades: () => [],
        } },
        { provide: GameStateService, useValue: {
          completedTechs: signal(['overdrive']),
          mercuryPurchasedUpgrades: signal([]),
        } },
        { provide: MercuryUpgradeService, useValue: { buyUpgrade: vi.fn() } },
        { provide: MercurySidebarLogicService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(MercurySidebarUpgradesTabComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).not.toContain('Overdrive');
    expect(element.querySelector('.mercury-sidebar__overdrive')).toBeNull();
  });
});
