import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { makeRegionSizeSnapshot } from '@app/core/testing/colonization-region-size-test-fixtures';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationRegionDefinition } from '@app/core/models/colonization.model';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { getCoherentColonizationPreparation, getSelectedColonizationPreparation } from './colonization-preparation-guard';
import { getColonizationPanelDetailRead } from './colonization-panel-detail.model';
import { hasCoherentPreparedScale } from './colonization-preparation-scale-guard';
import type { ColonizationPanelPreparation, ColonizationPreparedDetail } from './colonization-preparation.model';
import { configureColonizationTest, mountColonizationPanel } from './colonization-panel.spec-helpers';
import { catalogPreparation, readScale, renderScale } from './colonization-region-scale.integration-helpers';

afterEach(() => TestBed.resetTestingModule());

describe('Plan10E catalog identity and UI authority boundaries', () => {
  it('guards world, region and map mismatches before Angular renders local facts', () => {
    const { detail, model } = catalogPreparation();
    expect(getCoherentColonizationPreparation(model, 'venus')).toBeNull();
    const foreignWorld = catalogPreparation(makeRegionSizeSnapshot('venus')).detail.regionScale;
    const foreignRegion = catalogPreparation(makeRegionSizeSnapshot(), 'region-1').detail.regionScale;
    const foreignMap = catalogPreparation(makeRegionSizeSnapshot('mars', 'foreign-map')).detail.regionScale;
    for (const regionScale of [foreignWorld, foreignRegion, foreignMap]) {
      const invalid = { ...model, detail: { ...detail, regionScale } };
      expect(getCoherentColonizationPreparation(invalid, 'mars')).toBeNull();
      const { host } = renderScale(getCoherentColonizationPreparation(invalid, 'mars')?.detail ?? null);
      expect(host.querySelector('.colonization-preparation__scale')).toBeNull();
      expect(host.textContent).not.toContain('approximately');
    }
    if (!model.economy) throw new Error('Expected nested economy');
    const row = model.economy.settlements[0];
    const invalidNested = { ...model, economy: { ...model.economy, settlements: [{ ...row,
      regionSize: foreignMap.regionSize }] } };
    expect(getCoherentColonizationPreparation(invalidNested, 'mars')).toBeNull();
  });

  it('keeps planet economics while selected-target mismatch hides local detail and founding', () => {
    const { model } = catalogPreparation();
    for (const target of [null, 'region-1', 'foreign-region']) {
      const selected = getSelectedColonizationPreparation(model, target);
      expect(selected?.detail).toBeNull();
      expect(selected?.founding).toBeNull();
      expect(selected?.economy).toBe(model.economy);
      expect(getCoherentColonizationPreparation(selected, 'mars')).toBe(selected);
      const { host } = renderScale(selected?.detail);
      expect(host.querySelector('.colonization-preparation__scale')).toBeNull();
    }
    const matching = getSelectedColonizationPreparation(model, 'region-0');
    expect(matching?.detail).toBe(model.detail);
    expect(matching?.founding).toBe(model.founding);
    expect(getColonizationPanelDetailRead({ selectedTargetId: 'region-1', prepared: model.detail,
      settlement: null, commitment: null, region: null }).kind).toBe('unavailable');
  });

  it.each(['incomplete', 'absent'] as const)('%s catalog authority never borrows a Medium estimate', mode => {
    const base = makeRegionSizeSnapshot();
    const roster = { ...base.roster, ordinaryRegionIds: [...base.roster.ordinaryRegionIds, 'missing'],
      memberships: [...base.roster.memberships, { mapId: base.mapId, planetId: base.planetId,
        regionId: 'missing', groupId: 'mars-surface-coastal' as const }],
      groups: base.roster.groups.map(group => ({ ...group, regionIds: [...group.regionIds, 'missing'] })) };
    const snapshot = mode === 'incomplete' ? { ...base, roster }
      : { purpose: 'real-map-unavailable' as const, mapId: base.mapId, planetId: base.planetId, roster: base.roster };
    const { catalog, model, detail } = catalogPreparation(snapshot);
    expect(getCoherentColonizationPreparation(model, 'mars')).toBe(model);
    expect(catalog.getGroup('mars-surface-coastal')?.result).toMatchObject({ status: 'unavailable',
      reason: mode === 'incomplete' ? 'missing-geometry' : 'absent-authority' });
    const read = readScale(detail);
    expect(read.current).toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(read.forecast).toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(read.current).not.toHaveProperty('softCapacity');
    const { host } = renderScale(detail);
    expect(host.textContent).toContain('Region size unavailable');
    expect(host.textContent).not.toContain('Region size: Medium');
    expect(host.textContent).not.toContain('approximately');
  });

  it('rejects invalid required Angular model shapes without weakening production types', () => {
    const { detail, model } = catalogPreparation();
    const { regionScale, ...missing } = detail;
    const malformed: readonly unknown[] = [missing, { ...missing, regionScale: undefined },
      { ...detail, regionScale: { ...regionScale, mapId: 'foreign-map' } }];
    for (const unknownDetail of malformed) {
      // Intentional hostile input: casts confined to tests; never used as a fixture template.
      const invalid = { ...model, detail: unknownDetail } as unknown as ColonizationPanelPreparation;
      expect(getCoherentColonizationPreparation(invalid, 'mars')).toBeNull();
      const { host } = renderScale(unknownDetail);
      expect(host.textContent).toContain('Region size unavailable');
      expect(host.textContent).not.toContain('approximately');
    }
  });

  it('an incomplete Venus surface group does not erase independent underwater scale', () => {
    const base = makeRegionSizeSnapshot('venus');
    const roster = { ...base.roster, ordinaryRegionIds: [...base.roster.ordinaryRegionIds, 'missing'],
      memberships: [...base.roster.memberships, { mapId: base.mapId, planetId: base.planetId,
        regionId: 'missing', groupId: 'venus-surface-coastal' as const }],
      groups: base.roster.groups.map(group => group.id === 'venus-surface-coastal'
        ? { ...group, regionIds: [...group.regionIds, 'missing'] } : group) };
    const { catalog, detail } = catalogPreparation({ ...base, roster }, 'region-3');
    expect(catalog.getGroup('venus-surface-coastal')?.result.status).toBe('unavailable');
    expect(catalog.getGroup('venus-underwater')?.result.status).toBe('ready');
    const { host } = renderScale(detail);
    expect(host.textContent).toContain('Region size: Small');
    expect(host.textContent).toContain(`approximately ${(1_050_000).toLocaleString()} residents`);
  });

  it('special details and prototype records cannot borrow even ready catalog area', () => {
    const { detail, model } = catalogPreparation(makeRegionSizeSnapshot('venus'));
    const { regionScale, ...site } = detail;
    const specials: readonly ColonizationPreparedDetail[] = [
      { ...site, kind: 'site', environment: 'cloud' },
      { kind: 'settlement', settlement: { kind: 'cloud', id: 'cloud', name: 'Cloud', planetId: 'venus',
        population: 100, siteId: 'sky', primaryFocus: 'city', foundedYear: 1 }, current: site.current,
        forecast: site.forecast, locationName: 'Sky', production: { status: 'approval_required', reason: 'cloud_development' },
        nextPopulationThreshold: null, growthPercent: null, secondaryRule: null },
      { kind: 'terminator', id: 'twilight', name: 'Twilight', population: 100, completedCapacity: 10_000,
        reservedBeds: 0, completedModules: 1, construction: 'Waiting', operation: 'Self-contained' },
      { kind: 'outpost', id: 'lab', name: 'Lab', staff: 100, researchStatus: 'Active',
        discoveryStatus: 'Recorded', importStatus: 'Supplied' },
    ];
    expect(regionScale.regionSize.read.status).toBe('ready');
    for (const special of specials) {
      const valid = { ...model, detail: special, founding: null };
      expect(getCoherentColonizationPreparation(valid, 'venus')).toBe(valid);
      const injected = { ...special, regionScale } as unknown as ColonizationPreparedDetail;
      expect(hasCoherentPreparedScale(injected, 'venus')).toBe(false);
      expect(getCoherentColonizationPreparation({ ...valid, detail: injected }, 'venus')).toBeNull();
      const { fixture, host } = renderScale(injected);
      expect(fixture.componentInstance.regionScale()).toBeNull();
      expect(host.textContent).not.toContain('Region size');
      expect(host.textContent).not.toContain('estimated settlement scale');
    }
    const prototype = getColonizationPanelDetailRead({ selectedTargetId: 'region-0', prepared: null,
      settlement: null, commitment: null,
      region: marsColonization.regions[0] as unknown as ColonizationRegionDefinition });
    expect(prototype.kind).toBe('prototype-region');
    const { fixture, host } = renderScale({ ...prototype, regionScale });
    expect(fixture.componentInstance.regionScale()).toBeNull();
    expect(host.textContent).not.toContain('approximately');
  });

  it('positive prepared eligibility still blocks funded founding in the existing shared form', () => {
    const { model } = catalogPreparation(makeRegionSizeSnapshot('venus'));
    configureColonizationTest('venus');
    TestBed.inject(ColonizationUiStateService).selectRegion('venus', 'region-0');
    const fixture = mountColonizationPanel('venus');
    fixture.componentRef.setInput('preparation', model);
    fixture.detectChanges();
    const actions = fixture.componentInstance.actions, host = fixture.nativeElement as HTMLElement;
    expect(actions.preparedAction()).toMatchObject({ kind: 'read-only', commandStatus: 'blocked',
      founding: { targetId: 'region-0', eligibility: { isEligible: true } } });
    expect(host.querySelectorAll('app-colonization-action-form')).toHaveLength(1);
    const button = host.querySelector<HTMLButtonElement>('.colonization-action-form__focuses button[disabled]');
    expect(button).not.toBeNull();
    expect(button?.disabled).toBe(true);
    expect(host.querySelector('input[type="range"]')).not.toBeNull();
    button?.click();
    fixture.detectChanges();
    expect(TestBed.inject(GameStateService).colonization().venus.commitments).toHaveLength(0);
    fixture.componentRef.setInput('preparation', null);
    fixture.detectChanges();
    expect(host.querySelectorAll('app-colonization-action-form')).toHaveLength(1);
    expect(host.querySelector('.colonization-action-form__focuses')).toBeNull();
    expect(host.querySelector('input[type="range"]')).not.toBeNull();
  });
});