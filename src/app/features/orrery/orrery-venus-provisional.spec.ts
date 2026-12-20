import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import venusMap from '../../../../public/data/ai/colonization/poc-geography/venus.json';
import { preparedColonizationContracts, venusColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, PlanetTerraformingState } from '@app/core/models';
import { createCloudSettlementTestRecord, createTerminatorCityTestRecord }
  from '@app/core/testing/colonization-state-test-fixtures';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { OrreryVenusProvisionalNetwork } from './orrery-venus-provisional-network';
import { getProvisionalVenusMarkerViews } from './orrery-venus-provisional-markers';
import { assignProvisionalCloudSites, getProvisionalCloudMarkerRadius, getProvisionalTerminatorPosition }
  from './orrery-venus-provisional-visuals';

const definition = venusColonization as unknown as ColonizationPlanetDefinition;
const map = parsePocGeographyMap(venusMap, definition);
const visuals = map.venusVisuals;
if (!visuals) throw new Error('Missing provisional Venus visuals');
const sites = preparedColonizationContracts.cloudSites;
const config = definition.cloudSettlements;
if (!config) throw new Error('Missing cloud configuration');
const palette = { urban: '#aaa', fields: '#7a7', infrastructure: '#ccc',
  transport: '#ddd', protectedEdge: '#4a7', lights: '#fd7',
  candidateContour: '#888', selectedContour: '#fa0', boundaryWidthPixels: 1.5 };

describe('provisional Venus visual data', () => {
  it('validates the display-only Terminator route', () => {
    const route = preparedColonizationContracts.terminator?.route;
    if (!route) throw new Error('Missing provisional Terminator route contract');
    expect(visuals.terminatorRoute).toHaveLength(route.segments.length + 1);
    expect(visuals.terminatorRoute[0]?.[0]).toBe(route.segments[0]?.startLongitudeDegrees);
    expect(visuals.terminatorRoute.at(-1)?.[0]).toBe(route.segments.at(-1)?.endLongitudeDegrees);
    expect(() => parsePocGeographyMap({ ...venusMap, venusVisuals: {
      ...venusMap.venusVisuals, terminatorRoute: [[-180, 0], [0, 0], [180, 5]],
    } }, definition)).toThrow('Provisional Terminator route');
  });

  it('binds markers to each saved site ID regardless of founding or record order', () => {
    const south = city('south-city', 5, 'venus-cloud-site-south');
    const north = city('north-city', 10, 'venus-cloud-site-north');
    const assignments = assignProvisionalCloudSites(sites, [north, south]);
    expect(assignments.map(item => [item.settlement.id, item.site.definition.id]))
      .toEqual([['north-city', 'venus-cloud-site-north'], ['south-city', 'venus-cloud-site-south']]);

    let projectedCoordinates: readonly [number, number] | null = null;
    getProvisionalVenusMarkerViews(visuals, sites, [south], [], {}, config, undefined, 10, 117, null,
      (coordinates) => {
       projectedCoordinates = [coordinates.longitude, coordinates.latitude];
       return { xPercent: 50, yPercent: 50, visible: true };
      });
    expect(projectedCoordinates).toEqual([-120, -45]);

    expect(() => assignProvisionalCloudSites(sites, [city('unknown', 1, 'missing-site')]))
      .toThrow('Unknown provisional Venus cloud site');
    expect(() => assignProvisionalCloudSites(sites, [north, city('duplicate', 1,
      'venus-cloud-site-north')])).toThrow('already occupied');
  });

  it('keeps the Terminator marker on its closed route at year and seam boundaries', () => {
    const cycle = 117 / 365.25;
    expect(getProvisionalTerminatorPosition(visuals.terminatorRoute, 10, 10, 117))
      .toEqual([-180, 0]);
    expect(getProvisionalTerminatorPosition(visuals.terminatorRoute, 10 + cycle / 2, 10, 117)[0])
      .toBeCloseTo(0);
    expect(getProvisionalTerminatorPosition(visuals.terminatorRoute, 10 + cycle, 10, 117)[0])
      .toBeCloseTo(-180);
    expect(getProvisionalTerminatorPosition(visuals.terminatorRoute, 11, 10, 117)[0])
      .not.toBe(-180);
  });

  it('draws dotted cloud edges and route, reuses geometry, and disposes resources', () => {
    const parent = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    parent.renderOrder = 4;
    const network = new OrreryVenusProvisionalNetwork();
    const settlements = [city('a', 1, 'venus-cloud-site-north'),
      city('b', 2, 'venus-cloud-site-equator')];
    const terminators = [createTerminatorCityTestRecord({ id: 'terminator', commissionedYear: 3 })];
    network.update(parent, 1, map, sites, settlements, terminators, {}, null, palette, 10, undefined, config);
    const group = parent.getObjectByName('provisional-venus-networks');
    expect(group?.children).toHaveLength(2);
    const line = group?.children[0];
    if (!(line instanceof THREE.Line)) throw new Error('Missing cloud link');
    expect(line.material).toBeInstanceOf(THREE.LineDashedMaterial);
    expect(line.renderOrder).toBeGreaterThan(parent.renderOrder);
    expect(line.material.depthTest).toBe(true);
    const route = group?.children[1];
    if (!(route instanceof THREE.Line)) throw new Error('Missing Terminator route');
    expect(route.renderOrder).toBeGreaterThan(parent.renderOrder);
    expect(route.material.depthTest).toBe(true);
    const geometry = line.geometry;
    const dispose = vi.spyOn(geometry, 'dispose');
    const initialMaterial = line.material;
    network.update(parent, 1, map, sites,
      settlements.map(settlement => ({ ...settlement, population: 12_000 })),
      terminators, {}, 'a', palette, 10, undefined, config);
    expect(line.geometry).toBe(geometry);
    expect(line.material).not.toBe(initialMaterial);
    network.clear();
    expect(dispose).toHaveBeenCalledOnce();
    expect(parent.getObjectByName('provisional-venus-networks')).toBeUndefined();
    parent.geometry.dispose();
    parent.material.dispose();
  });

  it('projects the Terminator marker onto its displayed route', () => {
    const parent = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const network = new OrreryVenusProvisionalNetwork();
    const terminator = createTerminatorCityTestRecord({ id: 'terminator', commissionedYear: 10 });
    network.update(parent, 1, map, sites, [], [terminator], {}, null, palette, 10, undefined, config);
    const route = parent.getObjectByName('provisional-venus-networks')?.children[0];
    if (!(route instanceof THREE.Line)) throw new Error('Missing Terminator route');
    const positions = route.geometry.getAttribute('position');
    const points = Array.from({ length: positions.count }, (_, index) =>
      new THREE.Vector3().fromBufferAttribute(positions, index));
    expect(points[0].distanceTo(points[points.length - 1])).toBeLessThan(0.00001);
    const projected: THREE.Vector3[] = [];
    for (let year = 10; year <= 110; year += 1) {
      getProvisionalVenusMarkerViews(visuals, sites, [], [terminator], {}, config, undefined, year, 117, null,
        (coordinates, radius) => {
          const latitude = THREE.MathUtils.degToRad(coordinates.latitude);
          const longitude = THREE.MathUtils.degToRad(coordinates.longitude);
          const marker = new THREE.Vector3(Math.cos(latitude) * Math.sin(longitude),
            Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude)).multiplyScalar(radius);
          projected.push(marker);
          const distances = points.slice(1).map((point, index) =>
            new THREE.Line3(points[index], point).closestPointToPoint(marker, true, new THREE.Vector3())
              .distanceTo(marker));
          expect(Math.min(...distances)).toBeLessThan(0.0011);
          return { xPercent: 50, yPercent: 50, visible: true };
        });
    }
    expect(projected.some(point => point.distanceTo(projected[0]) > 1)).toBe(true);
    network.clear();
    parent.geometry.dispose();
    parent.material.dispose();
  });

  it('keeps cloud sites independent of the provisional Terminator route', () => {
    const parent = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const network = new OrreryVenusProvisionalNetwork();
    network.update(parent, 1, { ...map, venusVisuals: undefined }, sites,
      [city('a', 1)], [], {}, null, palette, 10, undefined, config);
    expect(parent.getObjectByName('provisional-venus-networks')).toBeDefined();
    expect(() => network.update(parent, 1, { ...map, venusVisuals: undefined }, sites, [],
      [createTerminatorCityTestRecord()], {}, null, palette, 10, undefined, config))
      .toThrow('Terminator route is required');
    network.clear();
    parent.geometry.dispose();
    parent.material.dispose();
  });

  it('updates both cloud link endpoints as settlements descend without replacing geometry', () => {
    const parent = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    const network = new OrreryVenusProvisionalNetwork();
    const settlements = [city('a', 1, 'venus-cloud-site-north'),
      city('b', 2, 'venus-cloud-site-equator')];
    const operatingStates = { b: 'grounded' as const };
    const terraform: PlanetTerraformingState = {
      planetId: 'venus', currentPhaseId: 'venus_phase_2_co2_removal', phaseStartYear: 0,
      effectivePhaseDuration: 100, activeChoiceIds: [], activeBoostIds: [],
      activeAlwaysAvailableIds: [], venusOpeningDecision: 'wild', sliderValues: {},
      pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
      completedPhaseIds: [], completedPhaseYears: {}, stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
      actionDeliveries: [], waterLevelKm3: 0, controlledWater: null,
    };
    network.update(parent, 1, map, sites, settlements, [], operatingStates, null, palette, 0, terraform, config);
    const line = parent.getObjectByName('provisional-venus-networks')?.children[0];
    if (!(line instanceof THREE.Line)) throw new Error('Missing cloud link');
    const geometry = line.geometry;
    const positions = geometry.getAttribute('position');
    const distances = geometry.getAttribute('lineDistance');
    const startRadius = new THREE.Vector3().fromBufferAttribute(positions, 0).length();
    expect(startRadius).toBeCloseTo(getProvisionalCloudMarkerRadius(settlements[0], 0, terraform, config));
    network.update(parent, 1, map, sites, settlements, [], operatingStates, null, palette, 100, terraform, config);
    expect(line.geometry).toBe(geometry);
    expect(geometry.getAttribute('lineDistance')).toBe(distances);
    expect(new THREE.Vector3().fromBufferAttribute(positions, 0).length()).toBeLessThan(startRadius);
    expect(new THREE.Vector3().fromBufferAttribute(positions, positions.count - 1).length())
      .toBeCloseTo(getProvisionalCloudMarkerRadius(settlements[1], 100, terraform, config, 'grounded'));
    network.clear();
    parent.geometry.dispose();
    parent.material.dispose();
  });
});

function city(id: string, foundedYear: number, siteId = 'venus-cloud-site-north') {
  return createCloudSettlementTestRecord({ id, name: id, foundedYear, siteId, population: 10_000 });
}
