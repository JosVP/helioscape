import { describe, expect, it } from 'vitest';
import { isSettlerTargetAvailabilityQuery } from './colonization-settler-target-query.validation';
import { getSettlerTargetAvailability } from '../systems/colonization/colonization-settler-target-availability';
import { cloudSettlerQuery, ordinarySettlerQuery } from '../systems/colonization/colonization-settler-test-fixtures';

describe('descriptor-safe complete settler target query', () => {
  it('requires every query field, rejects aliases/defaults and accepts null missing dependencies', () => {
    const base = ordinarySettlerQuery();
    expect(isSettlerTargetAvailabilityQuery(base)).toBe(true);
    expect(isSettlerTargetAvailabilityQuery(cloudSettlerQuery())).toBe(true);
    for (const key of Object.keys(base)) {
      const incomplete = { ...base } as Record<string, unknown>;
      delete incomplete[key];
      expect(isSettlerTargetAvailabilityQuery(incomplete), key).toBe(false);
    }
    expect(isSettlerTargetAvailabilityQuery({ ...base, canDispatch: true })).toBe(false);
    expect(isSettlerTargetAvailabilityQuery({ ...base, ordinaryReach: null, ordinaryEnvironmentPermission: null,
      focusDefinitions: null, cloudSites: null, investmentPresets: null, namePolicy: null })).toBe(true);
  });

  it('rejects every hidden/accessor/foreign query property without reading getters', () => {
    const base = ordinarySettlerQuery();
    let reads = 0;
    for (const key of Object.keys(base)) {
      const hidden = Object.defineProperty({ ...base }, key, { enumerable: false, value: Reflect.get(base, key) });
      const getter = Object.defineProperty({ ...base }, key, { enumerable: true, get: () => { reads += 1; return null; } });
      expect(isSettlerTargetAvailabilityQuery(hidden)).toBe(false);
      expect(isSettlerTargetAvailabilityQuery(getter)).toBe(false);
    }
    expect(isSettlerTargetAvailabilityQuery(Object.create(base))).toBe(false);
    expect(isSettlerTargetAvailabilityQuery({ ...base, [Symbol('hidden')]: true })).toBe(false);
    expect(reads).toBe(0);
  });

  it('malformed unrelated supplied complete facts reject even existing target or missing reach', () => {
    const base = ordinarySettlerQuery();
    for (const changed of [{ namePolicy: {} }, { investmentPresets: [] }, { focusDefinitions: [] },
      { cloudSites: [{}] }, { ordinaryEnvironmentPermission: { eligible: true } },
      { settlements: [{ ...base.settlements[0], population: 0.5 }] },
      { ordinaryReach: { graph: {}, state: {} } }]) {
      expect(getSettlerTargetAvailability({ ...base, target: { kind: 'existing_settlement', planetId: 'mars', settlementId: 'home' },
        ordinaryReach: null, ...changed })).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('nested reach graph/state/claims/environment accessors and hidden values never execute', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    let reads = 0;
    const getter = (object: object, key: string): object => Object.defineProperty({ ...object }, key,
      { enumerable: true, get: () => { reads += 1; return 'bad'; } });
    const hidden = (object: object, key: string): object => Object.defineProperty({ ...object }, key,
      { enumerable: false, value: 'bad' });
    for (const decorate of [getter, hidden]) {
      for (const changed of [
        { ordinaryReach: decorate(base.ordinaryReach, 'graph') },
        { ordinaryReach: { ...base.ordinaryReach, graph: decorate(base.ordinaryReach.graph, 'regions') } },
        { ordinaryReach: { ...base.ordinaryReach, state: decorate(base.ordinaryReach.state, 'reservations') } },
        { pendingOrdinaryProjects: [decorate(base.pendingOrdinaryProjects[0] ?? {}, 'target')] },
        { ordinaryEnvironmentPermission: decorate(base.ordinaryEnvironmentPermission ?? {}, 'eligibility') },
        { namePolicy: decorate(base.namePolicy ?? {}, 'minimumNameLength') },
        { investmentPresets: [decorate(base.investmentPresets?.[0] ?? {}, 'mercuryCost')] },
        { focusDefinitions: [decorate(base.focusDefinitions?.[0] ?? {}, 'allowedOrdinaryEnvironments')] },
      ]) expect(isSettlerTargetAvailabilityQuery({ ...base, ...changed })).toBe(false);
    }
    expect(reads).toBe(0);
  });

  it('rejects sparse/foreign/accessor nested arrays and malformed authored sites', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    for (const changed of [{ settlements: new Array(1) }, { pendingOrdinaryProjects: new Array(1) },
      { pendingCloudProjects: Object.assign([], { extra: 1 }) },
      { cloudSites: Object.setPrototypeOf([], Object.create(Array.prototype)) },
      { ordinaryReach: { ...base.ordinaryReach, graph: { ...base.ordinaryReach.graph, regions: new Array(1) } } },
      { ordinaryReach: { ...base.ordinaryReach, state: { ...base.ordinaryReach.state, reservations: new Array(1) } } },
    ]) expect(isSettlerTargetAvailabilityQuery({ ...base, ...changed })).toBe(false);
    const cloud = cloudSettlerQuery();
    for (const changed of [{ planetId: 'mars' }, { allowedFocuses: ['mining'] },
      { characteristics: { fertility: 0, habitability: 3, minerals: 0 } }]) {
      expect(isSettlerTargetAvailabilityQuery({ ...cloud, cloudSites: cloud.cloudSites?.map(site => ({ ...site, ...changed })) }))
        .toBe(false);
    }
  });

  it('rejects foreign nested permission arrays before actual guards can iterate their prototype', () => {
    let reads = 0;
    const foreign = (items: readonly string[]): unknown => Object.setPrototypeOf([...items],
      Object.defineProperty(Object.create(Array.prototype), Symbol.iterator, {
        get: () => { reads += 1; throw new Error('Must not read foreign iterator'); },
      }));
    const base = ordinarySettlerQuery();
    const cloud = cloudSettlerQuery();
    expect(isSettlerTargetAvailabilityQuery({ ...base, focusDefinitions: base.focusDefinitions?.map(focus => ({
      ...focus, allowedOrdinaryEnvironments: foreign(focus.allowedOrdinaryEnvironments),
    })) })).toBe(false);
    expect(isSettlerTargetAvailabilityQuery({ ...cloud, cloudSites: cloud.cloudSites?.map(site => ({
      ...site, allowedFocuses: foreign(site.allowedFocuses),
    })) })).toBe(false);
    expect(reads).toBe(0);
  });

  it('validates graphs, complete reservation roots and current permission world/region', () => {
    const base = ordinarySettlerQuery();
    if (base.ordinaryReach === null) throw new Error('Expected reach');
    expect(isSettlerTargetAvailabilityQuery({ ...base, ordinaryReach: { ...base.ordinaryReach,
      graph: { ...base.ordinaryReach.graph, regions: base.ordinaryReach.graph.regions.map(region => ({
        ...region, neighborRegionIds: ['unknown'],
      })) } } })).toBe(false);
    for (const changed of [{ planetId: 'venus' }, { regionId: 'unknown' }, { environment: 'underwater' }]) {
      expect(isSettlerTargetAvailabilityQuery({ ...base, ordinaryEnvironmentPermission: {
        ...base.ordinaryEnvironmentPermission, ...changed,
      } })).toBe(false);
    }
  });
});