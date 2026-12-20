import * as THREE from 'three';
import type { OrdinarySettlementRecord, PocGeographyMap, RegionalOrCloudSettlementRecord } from '@app/core/models';
import { resolveColonizationNetwork } from './orrery-colonization-network';
import type { ColonizationNetworkEdge } from './orrery-colonization-network';
import type { ColonizationSurfacePalette } from './orrery-colonization-surface.model';

export const COLONIZATION_NETWORK_RADIUS = 1.015;

interface NetworkLine {
  readonly edge: ColonizationNetworkEdge;
  readonly line: THREE.Line;
}

/** Geometry changes only with the map or settlement identities, never with population. */
export class OrreryColonizationNetworkController {
  private map: PocGeographyMap | null = null;
  private topology = '';
  private group: THREE.Group | null = null;
  private lines: NetworkLine[] = [];
  private normal: THREE.LineBasicMaterial | null = null;
  private selected: THREE.LineBasicMaterial | null = null;

  update(parent: THREE.Mesh, radius: number, map: PocGeographyMap,
    settlements: readonly RegionalOrCloudSettlementRecord[], selectedId: string | null,
    selectedRegionId: string | null, palette: ColonizationSurfacePalette): void {
    const ordinary = settlements.filter((city): city is OrdinarySettlementRecord =>
      city.planetId === map.planetId && city.kind === 'ordinary');
    const topology = JSON.stringify(ordinary.map(city => [city.id, city.regionId])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
    if (this.map !== map || this.topology !== topology || this.group?.parent !== parent) {
      const edges = resolveColonizationNetwork(map, ordinary);
      const anchors = new Map(map.boundaries.map(boundary =>
        [boundary.regionId, boundary.interiorAnchor]));
      for (const edge of edges) {
        if (!anchors.has(edge.fromRegionId) || !anchors.has(edge.toRegionId)) {
          throw new Error('Network edge requires both region anchors');
        }
      }
      this.clear();
      this.map = map;
      this.topology = topology;
      this.group = new THREE.Group();
      this.group.name = 'colonization-network';
      const normal = new THREE.LineBasicMaterial({ color: palette.candidateContour,
        transparent: true, opacity: 0.45, depthTest: true, depthWrite: false });
      this.normal = normal;
      this.selected = new THREE.LineBasicMaterial({ color: palette.selectedContour,
        transparent: true, opacity: 0.95, depthTest: true, depthWrite: false });
      this.lines = edges.map(edge => {
        const from = anchors.get(edge.fromRegionId), to = anchors.get(edge.toRegionId);
        if (!from || !to) throw new Error('Network edge requires both region anchors');
        const line = new THREE.Line(makeColonizationNetworkArc(from, to, radius), normal);
        // Draw after the transparent globe; depth testing still hides far-side links.
        line.renderOrder = parent.renderOrder + 1;
        this.group?.add(line);
        return { edge, line };
      });
      parent.add(this.group);
    }
    for (const { edge, line } of this.lines) {
      const highlighted = selectedId !== null
        ? selectedId === edge.fromId || selectedId === edge.toId
        : selectedRegionId === edge.fromRegionId || selectedRegionId === edge.toRegionId;
      if (!this.normal || !this.selected) throw new Error('Network materials are not initialized');
      line.material = highlighted ? this.selected : this.normal;
    }
  }

  clear(): void {
    this.group?.removeFromParent();
    this.lines.forEach(({ line }) => line.geometry.dispose());
    this.group?.clear();
    this.normal?.dispose();
    this.selected?.dispose();
    this.map = null;
    this.topology = '';
    this.group = null;
    this.lines = [];
    this.normal = null;
    this.selected = null;
  }
}

export function makeColonizationNetworkArc(from: readonly [number, number], to: readonly [number, number],
  radius: number): THREE.BufferGeometry {
  const start = vector(from), end = vector(to);
  const rotation = new THREE.Quaternion().setFromUnitVectors(start, end);
  const points: THREE.Vector3[] = [];
  for (let index = 0; index <= 32; index += 1) {
    const step = new THREE.Quaternion().slerp(rotation, index / 32);
    points.push(start.clone().applyQuaternion(step).multiplyScalar(radius * COLONIZATION_NETWORK_RADIUS));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

function vector(position: readonly [number, number]): THREE.Vector3 {
  const longitude = THREE.MathUtils.degToRad(position[0]);
  const latitude = THREE.MathUtils.degToRad(position[1]);
  return new THREE.Vector3(Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude));
}
