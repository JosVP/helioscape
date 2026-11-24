import { describe, expect, it } from 'vitest';
import { isHypotheticalSettlerFlight, isPreparedSettlerTarget, isPreparedUnfundedSettlerDraft,
  isSettlerAccountingQuery } from './colonization-settler.validation';
import { cloudSettlerTarget, ordinarySettlerTarget, settlerDraft,
  settlerFlight } from '../systems/colonization/colonization-settler-test-fixtures';

describe('strict unfunded draft/target/hypothetical transit shapes', () => {
  it('keeps every founding and cloud identity/detail, not paid receipt or prototype year aliases', () => {
    for (const target of [ordinarySettlerTarget(), cloudSettlerTarget(), settlerFlight().target]) {
      expect(isPreparedSettlerTarget(target)).toBe(true);
      const flight = { ...settlerFlight(), target };
      expect(isHypotheticalSettlerFlight(JSON.parse(JSON.stringify(flight)))).toBe(true);
      for (const key of Object.keys(target)) {
        const incomplete = { ...target } as Record<string, unknown>;
        delete incomplete[key];
        expect(isPreparedSettlerTarget(incomplete), key).toBe(false);
      }
      expect(isPreparedSettlerTarget({ ...target, paid: true })).toBe(false);
    }
    const { launchedYear: _removed, ...rest } = settlerFlight();
    expect(isHypotheticalSettlerFlight(rest)).toBe(false);
    expect(isHypotheticalSettlerFlight({ ...settlerFlight(), fundingConfirmed: true })).toBe(false);
  });

  it('existing arrivals target only ID/world; copied population/name rejected', () => {
    expect(isPreparedSettlerTarget({ ...settlerFlight().target, name: 'Copied', population: 19 })).toBe(false);
  });

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1'])('flight requires positive safe people %s', settlers => {
    expect(isHypotheticalSettlerFlight({ ...settlerFlight(), settlers })).toBe(false);
  });

  it('permits hypothetical same instant metadata, never interpreting it as live travel permission', () => {
    expect(isHypotheticalSettlerFlight({ ...settlerFlight(), launchedYear: 2100.5, arrivalYear: 2100.5,
      propulsionMode: 'fusion' })).toBe(true);
    for (const fields of [{ launchedYear: 0 }, { launchedYear: -1 }, { launchedYear: Infinity },
      { arrivalYear: NaN }, { arrivalYear: 2099 }, { propulsionMode: 'warp' }]) {
      expect(isHypotheticalSettlerFlight({ ...settlerFlight(), ...fields })).toBe(false);
    }
  });

  it('rejects foreign worlds, invalid focus/environment, names/IDs and project speeds', () => {
    const ordinary = ordinarySettlerTarget();
    for (const fields of [{ planetId: 'earth' }, { planetId: 'venus', environment: 'marine' },
      { environment: 'coastal' }, { planetId: 'venus', environment: 'underwater', primaryFocus: 'mining' },
      { primaryFocus: 'industry' }, { settlementName: '' }, { projectId: ' ' },
      { investmentPresetId: 'instant' }, { regionId: 3 }]) {
      expect(isPreparedSettlerTarget({ ...ordinary, ...fields })).toBe(false);
    }
    for (const fields of [{ planetId: 'mars' }, { siteId: null }, { primaryFocus: 'mining' }, { name: '' }]) {
      expect(isPreparedSettlerTarget({ ...cloudSettlerTarget(), ...fields })).toBe(false);
    }
    expect(isPreparedUnfundedSettlerDraft({ ...settlerDraft(), settlers: 0 })).toBe(true);
  });

  it('rejects inherited, hidden, symbol and accessor payloads without invoking getters', () => {
    let reads = 0;
    const target = ordinarySettlerTarget();
    for (const key of Object.keys(target)) {
      const accessor = Object.defineProperty({ ...target }, key, { enumerable: true, get: () => { reads += 1; return 'x'; } });
      const hidden = Object.defineProperty({ ...target }, key, { enumerable: false, value: Reflect.get(target, key) });
      expect(isPreparedSettlerTarget(accessor)).toBe(false);
      expect(isPreparedSettlerTarget(hidden)).toBe(false);
    }
    expect(isPreparedSettlerTarget(Object.create(target))).toBe(false);
    expect(isPreparedSettlerTarget({ ...target, [Symbol('hidden')]: 1 })).toBe(false);
    expect(isPreparedUnfundedSettlerDraft(Object.defineProperty({ ...settlerDraft() }, 'target', {
      enumerable: true, get: () => { reads += 1; return target; } }))).toBe(false);
    expect(isHypotheticalSettlerFlight(Object.defineProperty({ ...settlerFlight() }, 'launchedYear', {
      enumerable: true, get: () => { reads += 1; return 2100; } }))).toBe(false);
    expect(reads).toBe(0);
  });

  it('rejects sparse, extra-slot, hidden-slot, getter-slot and foreign-prototype arrays', () => {
    let reads = 0;
    const arrays: unknown[] = [new Array(1), Object.assign([settlerDraft()], { extra: 1 }),
      Object.defineProperty([settlerDraft()], '0', { enumerable: false, value: settlerDraft() }),
      Object.defineProperty([settlerDraft()], '0', { enumerable: true, get: () => { reads += 1; return settlerDraft(); } }),
      Object.setPrototypeOf([settlerDraft()], Object.create(Array.prototype))];
    for (const allocations of arrays) expect(isSettlerAccountingQuery({ unallocatedOnEarth: 0,
      allocations, inFlight: [], residentPopulation: 0 })).toBe(false);
    expect(reads).toBe(0);
  });
});