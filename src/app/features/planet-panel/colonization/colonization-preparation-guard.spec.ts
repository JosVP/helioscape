import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { ColonizationPanelPreparation } from './colonization-preparation.model';
import { preparation, preparedRegion } from './colonization-preparation.spec-helpers';
import { getCoherentColonizationPreparation } from './colonization-preparation-guard';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';
import { PlanetOverviewComponent } from '../overview/overview.component';
import { planetOutpost } from '@app/core/systems/colonization/colonization-economy-test-fixtures';

function foreignEconomy(): ColonizationPanelPreparation['economy'] {
  const economy = preparation().economy;
  return economy ? { ...economy, planetId: 'venus', settlements: [] } : null;
}

describe('shared nested preparation location contracts', () => {
  const invalidModels = (): ColonizationPanelPreparation[] => {
    const model = preparation(), detail = preparedRegion(), economy = foreignEconomy();
    if (!economy) throw new Error('Missing fixture economy');
    return [
      { ...model, economy },
      { ...model, milestone: { economy, isUnlocked: true, venusSpin: 'spun', terminators: [], achievement: null } },
      { ...model, detail: { ...detail, kind: 'site', environment: 'cloud' }, founding: null },
      { ...model, detail: { ...detail, environment: 'cloud' }, founding: null },
      { ...model, detail: { ...detail, kind: 'site' }, founding: null },
      { ...model, founding: model.founding ? { ...model.founding, targetId: 'mars_arcadia' } : null },
      { ...model, history: { civilizationAchievement: { year: 10, profileId: 'venus_spun' },
        terraformingCompletionAchievement: null } },
    ];
  };
  it('rejects foreign nested world, atmospheric location, mismatched target and history in both consumers', () => {
    configureColonizationTest('mars');
    const panel = mountColonizationPanel('mars');
    const overview = TestBed.createComponent(PlanetOverviewComponent);
    overview.componentRef.setInput('planetId', 'mars');
    overview.componentRef.setInput('mode', 'overview');
    for (const model of invalidModels()) {
      expect(getCoherentColonizationPreparation(model, 'mars')).toBeNull();
      panel.componentRef.setInput('preparation', model);
      overview.componentRef.setInput('colonizationPreparation', model);
      panel.detectChanges();
      overview.detectChanges();
      expect(panel.componentInstance.state.preparation()).toBeNull();
      expect(overview.componentInstance.preparedColonization()).toBeNull();
      expect((overview.nativeElement as HTMLElement).querySelector('.colonization-preparation__resource')).toBeNull();
    }
  });
  it('checks nested settlement and outpost identity, not just the query envelope', () => {
    const model = preparation(), economy = model.economy;
    if (!economy) throw new Error('Missing fixture economy');
    const row = economy.settlements[0];
    expect(getCoherentColonizationPreparation({ ...model, economy: { ...economy,
      settlements: [{ ...row, settlement: { ...row.settlement, planetId: 'venus' } }] } }, 'mars')).toBeNull();
    expect(getCoherentColonizationPreparation({ ...model, economy: { ...economy,
      outposts: [{ ...planetOutpost, outpost: { ...planetOutpost.outpost, planetId: 'venus' } }] } }, 'mars')).toBeNull();
    expect(getCoherentColonizationPreparation({ ...model, detail: { kind: 'settlement',
      settlement: { kind: 'cloud', id: 'foreign-city', name: 'Foreign city', planetId: 'venus',
        population: 10_000, siteId: 'foreign-site', primaryFocus: 'city', foundedYear: 1 },
      locationName: 'Foreign site', current: row.characteristics, forecast: null,
      production: { status: 'approval_required', reason: 'cloud_development' },
      nextPopulationThreshold: null, growthPercent: null, secondaryRule: null } }, 'mars')).toBeNull();
  });
  it('accepts coherent ordinary regions and Venus atmospheric sites without relabelling', () => {
    const model = preparation();
    expect(getCoherentColonizationPreparation(model, 'mars')).toBe(model);
    const venus: ColonizationPanelPreparation = { ...model, planetId: 'venus', economy: null,
      detail: { ...preparedRegion(), id: 'site-one', kind: 'site', environment: 'cloud' },
      founding: null, firstRegionContext: 'cloud' };
    expect(getCoherentColonizationPreparation(venus, 'venus')).toBe(venus);
  });
});