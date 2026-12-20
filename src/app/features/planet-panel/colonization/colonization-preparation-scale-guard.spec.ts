import { describe, expect, it, vi } from 'vitest';
import type { PreparedRegionSizeRead } from '@app/core/models/colonization-region-size-catalog.model';
import { isPlanetEconomyQuery } from '@app/core/models/colonization-economy-query.validation';
import type { ColonizationPanelPreparation, ColonizationPreparedDetail } from './colonization-preparation.model';
import { getPreparedRegionScaleRead } from '@app/core/systems/colonization/colonization-region-scale-read';
import { preparation, preparedRegion } from './colonization-preparation.spec-helpers';
import { hasCoherentPreparedScale } from './colonization-preparation-scale-guard';
import { getCoherentColonizationPreparation, getSelectedColonizationPreparation } from './colonization-preparation-guard';

function sameRegionModel(): ColonizationPanelPreparation {
  const model = preparation(), detail = preparedRegion(), economy = model.economy;
  if (!economy) throw new Error('Missing fixture economy');
  const row = economy.settlements[0];
  if (row.settlement.kind !== 'ordinary') throw new Error('Expected ordinary fixture');
  return { ...model, economy: { ...economy, settlements: [{ ...row,
    settlement: { ...row.settlement, regionId: detail.id }, regionSize: detail.regionScale.regionSize }] } };
}

// Hostile contract inputs remain spec-only; never weaken the production discriminants.
function rejectDetail(detail: unknown): void {
  expect(hasCoherentPreparedScale(detail as ColonizationPreparedDetail, 'mars')).toBe(false);
  expect(getCoherentColonizationPreparation({ ...preparation(), detail } as unknown as ColonizationPanelPreparation,
    'mars')).toBeNull();
}

describe('Plan10D exact prepared scale guard', () => {
  it('requires own enumerable detail scale, never reading accessors or inherited scale', () => {
    const detail = preparedRegion(), { regionScale, ...missing } = detail;
    rejectDetail(missing);
    rejectDetail({ ...missing, regionScale: undefined });
    const inherited = { ...missing };
    Object.setPrototypeOf(inherited, { regionScale });
    rejectDetail(inherited);
    rejectDetail(Object.defineProperty({ ...missing }, 'regionScale', { value: regionScale }));
    const getter = vi.fn(() => { throw new Error('Must not execute'); });
    rejectDetail(Object.defineProperty({ ...missing }, 'regionScale', { enumerable: true, get: getter }));
    expect(getter).not.toHaveBeenCalled();
  });

  it.each(['mapId', 'regionSize', 'populationTuning'])('requires own scale fact %s without executing getters', key => {
    const detail = preparedRegion(), facts = { ...detail.regionScale };
    Reflect.deleteProperty(facts, key);
    rejectDetail({ ...detail, regionScale: facts });
    rejectDetail({ ...detail, regionScale: { ...facts, [key]: undefined } });
    const inherited = { ...facts };
    Object.setPrototypeOf(inherited, { [key]: detail.regionScale[key as keyof typeof detail.regionScale] });
    rejectDetail({ ...detail, regionScale: inherited });
    const getter = vi.fn(() => { throw new Error('Must not execute'); });
    Object.defineProperty(facts, key, { enumerable: true, get: getter });
    rejectDetail({ ...detail, regionScale: facts });
    expect(getter).not.toHaveBeenCalled();
  });

  it('rejects outer/inner map, wrong world and wrong region independently', () => {
    const detail = preparedRegion(), facts = detail.regionScale, size = facts.regionSize;
    rejectDetail({ ...detail, regionScale: { ...facts, mapId: 'foreign-map' } });
    rejectDetail({ ...detail, regionScale: { ...facts, regionSize: { ...size,
      read: { ...size.read, planetId: 'venus', groupId: 'venus-surface-coastal' } } } });
    rejectDetail({ ...detail, regionScale: { ...facts, regionSize: { ...size,
      read: { ...size.read, regionId: 'mars_arcadia' } } } });
  });

  it('rejects a coherent foreign outer/inner map when nested row maps differ', () => {
    const model = sameRegionModel(), detail = preparedRegion(), facts = detail.regionScale;
    const foreign = { ...detail, regionScale: { ...facts, mapId: 'foreign-map',
      regionSize: { ...facts.regionSize, read: { ...facts.regionSize.read, mapId: 'foreign-map' } } } };
    expect(hasCoherentPreparedScale(foreign, 'mars')).toBe(true);
    expect(getCoherentColonizationPreparation({ ...model, detail: foreign }, 'mars')).toBeNull();
    if (!model.economy) throw new Error('Missing fixture economy');
    expect(getCoherentColonizationPreparation({ ...model, detail: foreign, economy: null, milestone: {
      economy: model.economy, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun', terminators: [], achievement: null } },
    'mars')).toBeNull();
  });

  it.each([{ category: 'large' }, { multiplier: 1.5 }, { steradians: 2 }, { medianSteradians: 2 }])(
    'rejects same-region disagreement %j in economy and milestone independently', patch => {
      const model = sameRegionModel(), economy = model.economy;
      if (!economy) throw new Error('Missing fixture economy');
      expect(getCoherentColonizationPreparation(model, 'mars')).toBe(model);
      const row = economy.settlements[0];
      const regionSize = { ...row.regionSize, read: { ...row.regionSize.read, ...patch } };
      const mismatched = { ...economy, settlements: [{ ...row, regionSize }] };
      expect(isPlanetEconomyQuery(mismatched)).toBe(true);
      for (const invalid of [{ ...model, economy: mismatched }, { ...model, economy: null,
        milestone: { economy: mismatched, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun', terminators: [], achievement: null } }]) {
        expect(getCoherentColonizationPreparation(invalid as ColonizationPanelPreparation, 'mars')).toBeNull();
      }
    });

  it('accepts explicit unavailable geometry/group/real map with unknown capacity, never baseline', () => {
    for (const reason of ['missing-geometry', 'incomplete-group', 'absent-authority'] as const) {
      const model = sameRegionModel(), detail = preparedRegion(), economy = model.economy;
      if (!economy) throw new Error('Missing fixture economy');
      const ready = detail.regionScale.regionSize.read;
      const regionSize: PreparedRegionSizeRead = {
        purpose: reason === 'absent-authority' ? 'real-map-unavailable' : 'sample',
        read: { status: 'unavailable', reason, mapId: ready.mapId, planetId: ready.planetId,
          regionId: ready.regionId, groupId: ready.groupId } };
      const regionScale = { ...detail.regionScale, regionSize };
      const unavailable = { ...model, detail: { ...detail, regionScale },
        economy: { ...economy, settlements: economy.settlements.map(row => ({ ...row, regionSize })) } };
      expect(hasCoherentPreparedScale(unavailable.detail, 'mars')).toBe(true);
      expect(getCoherentColonizationPreparation(unavailable, 'mars')).toBe(unavailable);
      const read = getPreparedRegionScaleRead({ planetId: 'mars', regionId: detail.id, regionScale,
        currentHabitabilityStars: 3, forecastHabitabilityStars: 5 });
      expect(read.regionSize).toEqual(regionSize);
      expect(read.current).toMatchObject({ status: 'approval_required', reason: 'region_size' });
      expect(read.forecast).toMatchObject({ status: 'approval_required', reason: 'region_size' });
      expect(read.current).not.toHaveProperty('softCapacity');
      const mixedPurpose = { ...unavailable, economy: { ...unavailable.economy,
        settlements: unavailable.economy.settlements.map(row => ({ ...row, regionSize: { ...regionSize,
          purpose: regionSize.purpose === 'sample' ? 'real-map-unavailable' as const : 'sample' as const } })) } };
      expect(getCoherentColonizationPreparation(mixedPurpose, 'mars')).toBeNull();
      expect(getCoherentColonizationPreparation({ ...unavailable, economy: null, milestone: {
        economy: mixedPurpose.economy, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun', terminators: [], achievement: null } },
      'mars')).toBeNull();
    }
  });

  it('rejects mismatched capacity/tier/size tuning in economy and milestone', () => {
    const model = sameRegionModel(), economy = model.economy, tuning = preparedRegion().regionScale.populationTuning;
    if (!economy || !tuning) throw new Error('Missing fixture tuning');
    for (const populationTuning of [null, { ...tuning, softCapacityPerHabitabilityStar: 1_000_000 },
      { ...tuning, tierThresholds: { ...tuning.tierThresholds, established: 0.2 } },
      { ...tuning, regionSize: { ...tuning.regionSize, minimumMultiplier: 0.8 } }]) {
      const mismatched = { ...economy, populationTuning };
      expect(isPlanetEconomyQuery(mismatched)).toBe(true);
      expect(getCoherentColonizationPreparation({ ...model, economy: mismatched }, 'mars')).toBeNull();
      expect(getCoherentColonizationPreparation({ ...model, economy: null, milestone: { economy: mismatched,
        isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'spun', terminators: [], achievement: null } }, 'mars')).toBeNull();
    }
  });

  it('requires matching scale for ordinary settlement detail, not just unoccupied regions', () => {
    const model = sameRegionModel(), row = model.economy?.settlements[0];
    if (!row || row.settlement.kind !== 'ordinary') throw new Error('Expected ordinary fixture');
    const detail: ColonizationPreparedDetail = { kind: 'settlement', settlement: row.settlement,
      regionScale: { ...preparedRegion().regionScale, regionSize: row.regionSize }, locationName: 'Elysium',
      current: row.characteristics, forecast: null,
      production: { status: 'approval_required', reason: 'economy_tuning' },
      nextPopulationThreshold: null, growthPercent: null, secondaryRule: null };
    const valid = { ...model, detail, founding: null };
    expect(getCoherentColonizationPreparation(valid, 'mars')).toBe(valid);
    const { regionScale, ...missing } = detail;
    rejectDetail(missing);
    rejectDetail({ ...detail, regionScale: { ...regionScale, regionSize: { ...regionScale.regionSize,
      read: { ...regionScale.regionSize.read, regionId: 'foreign-region' } } } });
  });

  it('forbids scale on sites, cloud settlements, Terminators and outposts even when undefined', () => {
    const { regionScale, ...site } = preparedRegion();
    const special: ColonizationPreparedDetail[] = [
      { ...site, kind: 'site', environment: 'cloud' },
      { kind: 'settlement', settlement: { kind: 'cloud', id: 'city', name: 'Cloud city', planetId: 'venus',
        siteId: 'site', population: 10_000, primaryFocus: 'city', foundedYear: 1,
        progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } }, locationName: 'Cloud site',
        current: site.current, forecast: null, production: { status: 'approval_required', reason: 'cloud_development' },
        nextPopulationThreshold: null, growthPercent: null, secondaryRule: null },
      { kind: 'terminator', id: 'project', name: 'Terminator', population: 0, completedCapacity: 0,
        reservedBeds: 0, completedModules: 0, construction: 'Pending', operation: 'Pending' },
      { kind: 'outpost', id: 'outpost', name: 'Outpost', staff: 100, researchStatus: 'Active',
        discoveryStatus: 'Pending', importStatus: 'Unknown' } ];
    for (const detail of special) {
      expect(hasCoherentPreparedScale(detail, 'venus')).toBe(true);
      for (const value of [undefined, regionScale]) {
        const invalid = { ...detail, regionScale: value } as unknown as ColonizationPreparedDetail;
        expect(hasCoherentPreparedScale(invalid, 'venus')).toBe(false);
        expect(getCoherentColonizationPreparation({ ...preparation(), planetId: 'venus', detail: invalid,
          economy: null, founding: null, firstRegionContext: null }, 'venus')).toBeNull();
      }
    }
  });

  it('keeps planetary economics with no detail or unrelated selection; hides only local facts', () => {
    const model = sameRegionModel(), noDetail = { ...model, detail: null, founding: null };
    expect(getCoherentColonizationPreparation(noDetail, 'mars')).toBe(noDetail);
    for (const target of [null, 'mars_arcadia']) {
      const selected = getSelectedColonizationPreparation(model, target);
      expect(selected).toMatchObject({ detail: null, founding: null });
      expect(selected?.economy).toBe(model.economy);
      expect(getCoherentColonizationPreparation(selected, 'mars')).toBe(selected);
    }
    expect(getSelectedColonizationPreparation(model, 'mars_elysium')?.detail).toBe(model.detail);
  });
});