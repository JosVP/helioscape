import * as THREE from 'three';
import type { CloudSettlementConfig, CloudSettlementOperatingState, PlanetTerraformingState,
  PocGeographyMap, RegionalOrCloudSettlementRecord, TerminatorCityRecord } from '@app/core/models';
import type { PreparedAtmosphericSiteDefinition }
  from '@app/core/models/colonization-prepared-atmospheric-site.model';
import type { RegionReachGraph } from '@app/core/models/colonization-reach.model';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';
import { makeColonizationNetworkArc } from './orrery-colonization-network-controller';
import { resolveRegionalNetwork } from './orrery-colonization-network';
import { assignProvisionalCloudSites, getProvisionalCloudMarkerRadius,
  PROVISIONAL_TERMINATOR_ROUTE_RADIUS }
  from './orrery-venus-provisional-visuals';

interface CloudLine {
  readonly fromId: string;
  readonly toId: string;
  readonly line: THREE.Line;
  readonly directions: Float32Array;
  fromRadius: number;
  toRadius: number;
}

/** Separate provisional atmospheric topology and Terminator route, never gameplay reach. */
export class OrreryVenusProvisionalNetwork {
  private map: PocGeographyMap | null = null;
  private signature = '';
  private group: THREE.Group | null = null;
  private lines: CloudLine[] = [];
  private materials: THREE.Material[] = [];
  private normal: THREE.LineDashedMaterial | null = null;
  private selected: THREE.LineDashedMaterial | null = null;

  update(parent: THREE.Mesh, radius: number, map: PocGeographyMap,
    sites: readonly PreparedAtmosphericSiteDefinition[],
    settlements: readonly RegionalOrCloudSettlementRecord[], terminatorCities: readonly TerminatorCityRecord[],
    operatingStates: Readonly<Record<string, CloudSettlementOperatingState>>, selectedId: string | null,
    palette: ColonizationSurfacePalette, year: number,
    terraforming: PlanetTerraformingState | undefined, config: CloudSettlementConfig | undefined): void {
    const visuals = map.venusVisuals;
    const hasClouds = settlements.some(city => city.kind === 'cloud');
    const hasTerminator = terminatorCities.length > 0;
    if ((!hasClouds && !hasTerminator) || (hasTerminator && !visuals)) {
      this.clear();
      if (hasTerminator && !visuals) {
        throw new Error('Provisional Venus Terminator route is required');
      }
      return;
    }
    const assignments = assignProvisionalCloudSites(sites, settlements);
    if (assignments.length > 0 && !config) {
      throw new Error('Provisional Venus cloud links require cloud configuration');
    }
    const signature = JSON.stringify([assignments.map(item =>
      [item.settlement.id, item.site.definition.id]), sites.map(site =>
      [site.definition.id, site.position, site.neighborSiteIds]), hasTerminator, visuals?.terminatorRoute]);
    if (this.map !== map || this.signature !== signature || this.group?.parent !== parent) {
      this.clear();
      this.map = map;
      this.signature = signature;
      const group = new THREE.Group();
      group.name = 'provisional-venus-networks';
      this.group = group;
      const normal = new THREE.LineDashedMaterial({ color: palette.candidateContour,
        transparent: true, opacity: 0.55, dashSize: radius * 0.035, gapSize: radius * 0.035,
        depthTest: true, depthWrite: false });
      this.normal = normal;
      this.selected = new THREE.LineDashedMaterial({ color: palette.selectedContour,
        transparent: true, opacity: 0.95, dashSize: radius * 0.035, gapSize: radius * 0.035,
        depthTest: true, depthWrite: false });
      this.materials.push(normal, this.selected);
      const graph: RegionReachGraph = { planetId: 'venus', regions: sites.map(site => ({
        id: site.definition.id, planetId: 'venus', neighborRegionIds: site.neighborSiteIds,
      })) };
      const edges = resolveRegionalNetwork(graph, assignments.map(item => ({
        id: item.settlement.id, regionId: item.site.definition.id,
      })));
      const sitePositions = new Map(sites.map(site => [site.definition.id,
        [site.position.longitudeDegrees, site.position.latitudeDegrees] as const]));
      this.lines = edges.map(edge => {
        const from = sitePositions.get(edge.fromRegionId), to = sitePositions.get(edge.toRegionId);
        if (!from || !to) throw new Error('Provisional cloud edge requires both sites');
        const line = new THREE.Line(makeColonizationNetworkArc(from, to, 1), normal);
        line.renderOrder = parent.renderOrder + 1;
        const positions = line.geometry.getAttribute('position');
        const directions = new Float32Array(positions.count * 3);
        for (let index = 0; index < positions.count; index += 1) {
          const direction = new THREE.Vector3().fromBufferAttribute(positions, index).normalize();
          direction.toArray(directions, index * 3);
        }
        group.add(line);
        return { fromId: edge.fromId, toId: edge.toId, line, directions,
          fromRadius: -1, toRadius: -1 };
      });
      if (hasTerminator && visuals) {
        const material = new THREE.LineBasicMaterial({ color: palette.selectedContour,
          transparent: true, opacity: 0.6, depthTest: true, depthWrite: false });
        this.materials.push(material);
        const route = new THREE.Line(createRouteGeometry(visuals.terminatorRoute, radius), material);
        route.renderOrder = parent.renderOrder + 1;
        group.add(route);
      }
      parent.add(group);
    }
    const radii = new Map(assignments.map(({ settlement }) => {
      if (!config) throw new Error('Provisional Venus cloud links require cloud configuration');
      return [settlement.id, radius * getProvisionalCloudMarkerRadius(settlement, year, terraforming,
        config, operatingStates[settlement.id])];
    }));
    for (const edge of this.lines) {
      const { fromId, toId, line } = edge;
      if (!this.normal || !this.selected) throw new Error('Cloud network materials are missing');
      line.material = selectedId === fromId || selectedId === toId ? this.selected : this.normal;
      const fromRadius = radii.get(fromId), toRadius = radii.get(toId);
      if (fromRadius === undefined || toRadius === undefined) {
        throw new Error('Provisional Venus cloud link endpoint is missing');
      }
      if (edge.fromRadius !== fromRadius || edge.toRadius !== toRadius) {
        updateCloudLine(edge, fromRadius, toRadius);
      }
    }
  }

  clear(): void {
    this.group?.removeFromParent();
    this.group?.traverse(object => { if (object instanceof THREE.Line) object.geometry.dispose(); });
    this.group?.clear();
    this.materials.forEach(material => material.dispose());
    this.group = null;
    this.lines = [];
    this.materials = [];
    this.normal = null;
    this.selected = null;
    this.map = null;
    this.signature = '';
  }
}

function updateCloudLine(edge: CloudLine, fromRadius: number, toRadius: number): void {
  const positions = edge.line.geometry.getAttribute('position');
  for (let index = 0; index < positions.count; index += 1) {
    const radius = THREE.MathUtils.lerp(fromRadius, toRadius, index / (positions.count - 1));
    positions.setXYZ(index, edge.directions[index * 3] * radius,
      edge.directions[index * 3 + 1] * radius, edge.directions[index * 3 + 2] * radius);
  }
  positions.needsUpdate = true;
  let distances = edge.line.geometry.getAttribute('lineDistance');
  if (!distances) {
    distances = new THREE.BufferAttribute(new Float32Array(positions.count), 1);
    edge.line.geometry.setAttribute('lineDistance', distances);
  }
  const previous = new THREE.Vector3();
  const current = new THREE.Vector3();
  let distance = 0;
  for (let index = 0; index < positions.count; index += 1) {
    current.fromBufferAttribute(positions, index);
    if (index > 0) distance += current.distanceTo(previous);
    distances.setX(index, distance);
    previous.copy(current);
  }
  distances.needsUpdate = true;
  edge.line.geometry.computeBoundingSphere();
  edge.fromRadius = fromRadius;
  edge.toRadius = toRadius;
}

function createRouteGeometry(route: readonly (readonly [number, number])[],
  radius: number): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let index = 1; index < route.length; index += 1) {
    const start = route[index - 1], end = route[index];
    if (!start || !end) throw new Error('Missing provisional route segment');
    const steps = Math.ceil((end[0] - start[0]) / 5);
    for (let step = 0; step < steps; step += 1) {
      const fraction = step / steps;
      const longitude = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(start[0], end[0], fraction));
      const latitude = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(start[1], end[1], fraction));
      points.push(new THREE.Vector3(Math.cos(latitude) * Math.sin(longitude),
        Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude))
        .multiplyScalar(radius * PROVISIONAL_TERMINATOR_ROUTE_RADIUS));
    }
  }
  if (points.length) points.push(points[0].clone());
  return new THREE.BufferGeometry().setFromPoints(points);
}
