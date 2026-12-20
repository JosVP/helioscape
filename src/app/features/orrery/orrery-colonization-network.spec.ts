import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import marsMap from '../../../../public/data/ai/colonization/poc-geography/mars.json';
import { marsColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, OrdinarySettlementRecord } from '@app/core/models';
import type { RegionReachGraph } from '@app/core/models/colonization-reach.model';
import { parsePocGeographyMap } from '@app/core/models/colonization-poc-geography.validation';
import { resolveColonizationNetwork } from './orrery-colonization-network';
import { OrreryColonizationNetworkController } from './orrery-colonization-network-controller';

const graph: RegionReachGraph = { planetId: 'mars', regions: [
  { id: 'a', planetId: 'mars', neighborRegionIds: ['b', 'd'] },
  { id: 'b', planetId: 'mars', neighborRegionIds: ['a', 'c'] },
  { id: 'c', planetId: 'mars', neighborRegionIds: ['b', 'd', 'e'] },
  { id: 'd', planetId: 'mars', neighborRegionIds: ['a', 'c'] },
  { id: 'e', planetId: 'mars', neighborRegionIds: ['c'] },
] };

describe('colonization visible network', () => {
  it('keeps branches and loops but omits shortcuts through occupied intermediates', () => {
    const cities = ['a', 'b', 'c', 'd', 'e'].map(id => city(id, id));
    const pairs = resolveColonizationNetwork(graph, cities).map(edge => edge.fromId + edge.toId);
    expect(pairs).toEqual(['ab', 'ad', 'bc', 'cd', 'ce']);
  });

  it('omits a pair if any equal shortest route crosses an occupied settlement', () => {
    expect(resolveColonizationNetwork(graph, [city('a', 'a'), city('b', 'b'), city('c', 'c')])
      .map(edge => edge.fromId + edge.toId)).toEqual(['ab', 'bc']);
    expect(resolveColonizationNetwork(graph, [city('a', 'a'), city('c', 'c')]))
      .toHaveLength(1);
  });

  it('omits distant ordinary settlements', () => {
    expect(resolveColonizationNetwork(graph, [city('a', 'a'), city('e', 'e')])).toEqual([]);
  });

  it('reuses edge geometry on population and selection changes and disposes it on clear', () => {
    const map = parsePocGeographyMap(marsMap,
      marsColonization as unknown as ColonizationPlanetDefinition);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    mesh.renderOrder = 4;
    const controller = new OrreryColonizationNetworkController();
    const palette = { urban: '#aaa', fields: '#7a7', infrastructure: '#ccc',
      transport: '#ddd', protectedEdge: '#4a7', lights: '#fd7',
      candidateContour: '#888', selectedContour: '#fa0', boundaryWidthPixels: 1.5 };
    const cities = [city('first', 'mars_arcadia'), city('second', 'mars_utopia')];
    controller.update(mesh, 1, map, cities, null, null, palette);
    const line = mesh.getObjectByName('colonization-network')?.children[0];
    expect(line).toBeInstanceOf(THREE.Line);
    if (!(line instanceof THREE.Line)) throw new Error('Missing network line');
    expect(line.renderOrder).toBeGreaterThan(mesh.renderOrder);
    expect(line.material.depthTest).toBe(true);
    const geometry = line.geometry;
    const dispose = vi.spyOn(geometry, 'dispose');
    const originalMaterial = line.material;
    controller.update(mesh, 1, map, [{ ...cities[0], population: 250_000 }, cities[1]],
      'first', null, palette);
    expect(line.geometry).toBe(geometry);
    expect(line.material).not.toBe(originalMaterial);
    expect(line.material.depthTest).toBe(true);
    controller.clear();
    expect(dispose).toHaveBeenCalledOnce();
    expect(mesh.getObjectByName('colonization-network')).toBeUndefined();
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
});

function city(id: string, regionId: string): OrdinarySettlementRecord {
  return { kind: 'ordinary', id, name: id, planetId: 'mars', regionId,
    environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2033,
    population: 10_000, secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } };
}
