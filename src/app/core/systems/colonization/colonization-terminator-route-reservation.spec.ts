import { describe, expect, it } from 'vitest';
import { createColonizationPlanetTestState, createTerminatorCityTestRecord }
  from '../../testing/colonization-state-test-fixtures';
import { getTerminatorReservedRouteRegionIds } from './colonization-terminator-route-reservation';

describe('Terminator route region reservation', () => {
  const routeRegionIds = ['venus_aphrodite_basin'];

  it('reserves the route before mirrors are operational and releases it after mirrors without a project or city', () => {
    const state = createColonizationPlanetTestState('venus');
    expect(getTerminatorReservedRouteRegionIds(routeRegionIds, state, false, false)).toEqual(routeRegionIds);
    expect(getTerminatorReservedRouteRegionIds(routeRegionIds, state, true, false)).toEqual([]);
    expect(getTerminatorReservedRouteRegionIds(routeRegionIds, state, false, true)).toEqual([]);
  });

  it('keeps regions reserved while an active project or commissioned city exists', () => {
    const project = {
      kind: 'terminator_commission' as const, id: 'project', cityId: 'city', name: 'City',
      routeId: 'route', startedYear: 2040, requiredComponentIds: ['package'],
      completedComponentIds: [], completedYear: null,
    };
    const pending = createColonizationPlanetTestState('venus', { terminatorProjects: {
      [project.id]: project,
    } });
    const city = createTerminatorCityTestRecord();
    const commissioned = createColonizationPlanetTestState('venus', { terminatorCities: {
      [city.id]: city,
    } });
    expect(getTerminatorReservedRouteRegionIds(routeRegionIds, pending, true, true)).toEqual(routeRegionIds);
    expect(getTerminatorReservedRouteRegionIds(routeRegionIds, commissioned, true, true)).toEqual(routeRegionIds);
  });

  it('does not infer an empty route when prepared route data is missing or malformed', () => {
    const state = createColonizationPlanetTestState('venus');
    expect(getTerminatorReservedRouteRegionIds(null, state, true, false)).toBeNull();
    expect(getTerminatorReservedRouteRegionIds(['route', 'route'], state, true, false)).toBeNull();
  });
});
