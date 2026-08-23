import { signal } from '@angular/core';
import type { MoonData } from '@app/core/models';
import * as THREE from 'three';
import type { OrreryPlanetCollections } from './orrery-planets';

const TOOLTIP_FADE_MS = 500;
const TOOLTIP_GAP_PX = 16;
const TOOLTIP_VERTICAL_GAP_PX = 16;
const TOOLTIP_MARGIN_PX = 8;
const TOOLTIP_HEIGHT_PX = 32;
const CONNECTOR_MOON_OFFSET_PX = 10;
const CONNECTOR_LABEL_OVERLAP_PX = 2;
const POSITION_SNAP_PX = 1;
const TOOLTIP_HORIZONTAL_PADDING_PX = 16;
const TOOLTIP_CHARACTER_WIDTH_PX = 7;
const MOVEMENT_DIRECTION_EPSILON_PX = 0.01;

export interface MoonTransitTooltipView {
  readonly moonId: string;
  readonly label: string;
  readonly opacity: number;
  readonly moonX: number;
  readonly moonY: number;
  readonly tooltipX: number;
  readonly tooltipY: number;
  readonly tooltipWidth: number;
  readonly lineX: number;
  readonly lineY: number;
  readonly lineLength: number;
  readonly lineAngle: number;
}

interface MoonTransitMission {
  readonly status: string;
}

interface MoonTransitLabelSource {
  readonly missions: Readonly<Record<string, MoonTransitMission>>;
  readonly timestampMs: number;
}

interface MoonScreenPosition {
  readonly x: number;
  readonly y: number;
}

export class OrreryMoonTransitLabels {
  readonly views = signal<readonly MoonTransitTooltipView[]>([]);
  private readonly labelStarts = new Map<string, number>();
  private readonly previousPositions = new Map<string, MoonScreenPosition>();
  private readonly previousSides = new Map<string, 'left' | 'right'>();

  constructor(
    moonDefinitions: readonly MoonData[],
    private readonly collections: OrreryPlanetCollections,
    private readonly getCamera: () => THREE.Camera,
    private readonly getViewport: () => DOMRect,
  ) {
    this.moonNames = new Map(moonDefinitions.map((moon) => [moon.id, moon.displayName]));
  }

  private readonly moonNames: ReadonlyMap<string, string>;

  update(source: MoonTransitLabelSource): void {
    const viewport = this.getViewport();
    if (viewport.width === 0 || viewport.height === 0) return;
    const activeMoonIds = new Set<string>();
    const views: MoonTransitTooltipView[] = [];
    for (const [moonId, mission] of Object.entries(source.missions)) {
      if (mission.status !== 'in_transit') continue;
      const moon = this.collections.moons.get(moonId);
      const label = this.moonNames.get(moonId);
      if (!moon?.mesh.visible || !label) continue;
      const position = projectMoon(moon.mesh, this.getCamera(), viewport);
      if (!position) continue;
      activeMoonIds.add(moonId);
      const startedAt = this.labelStarts.get(moonId) ?? source.timestampMs;
      this.labelStarts.set(moonId, startedAt);
      views.push(this.createView(moonId, label, position, viewport, source.timestampMs - startedAt));
    }
    this.clearInactiveState(activeMoonIds);
    this.views.set(views);
  }

  clear(): void {
    this.labelStarts.clear();
    this.previousPositions.clear();
    this.previousSides.clear();
    this.views.set([]);
  }

  private createView(moonId: string, label: string, position: MoonScreenPosition,
    viewport: DOMRect, elapsedMs: number): MoonTransitTooltipView {
    const tooltipWidth = estimateTooltipWidth(label);
    const previous = this.previousPositions.get(moonId);
    const preferredSide = resolvePreferredSide(previous, position, this.previousSides.get(moonId));
    const side = resolveTooltipSide(preferredSide, position.x, tooltipWidth, viewport.width);
    const tooltipX = resolveTooltipX(side, position.x, tooltipWidth, viewport.width);
    const tooltipY = resolveTooltipY(position.y, viewport.height);
    const lineEndX = side === 'left'
      ? tooltipX + tooltipWidth - CONNECTOR_LABEL_OVERLAP_PX
      : tooltipX + CONNECTOR_LABEL_OVERLAP_PX;
    const lineEndY = tooltipY < position.y
      ? tooltipY + TOOLTIP_HEIGHT_PX - CONNECTOR_LABEL_OVERLAP_PX
      : tooltipY + CONNECTOR_LABEL_OVERLAP_PX;
    const connectorDeltaX = lineEndX - position.x;
    const connectorDeltaY = lineEndY - position.y;
    const connectorDistance = Math.hypot(connectorDeltaX, connectorDeltaY) || 1;
    const lineX = roundToPixel(position.x + connectorDeltaX / connectorDistance * CONNECTOR_MOON_OFFSET_PX);
    const lineY = roundToPixel(position.y + connectorDeltaY / connectorDistance * CONNECTOR_MOON_OFFSET_PX);
    const lineLength = roundToPixel(Math.hypot(lineEndX - lineX, lineEndY - lineY));
    this.previousPositions.set(moonId, position);
    this.previousSides.set(moonId, side);
    return {
      moonId, label, opacity: clamp(elapsedMs / TOOLTIP_FADE_MS, 0, 1),
      moonX: position.x, moonY: position.y, tooltipX, tooltipY, tooltipWidth,
      lineX, lineY, lineLength,
      lineAngle: roundToPixel(Math.atan2(lineEndY - lineY, lineEndX - lineX) * 180 / Math.PI),
    };
  }

  private clearInactiveState(activeMoonIds: ReadonlySet<string>): void {
    for (const moonId of this.labelStarts.keys()) {
      if (activeMoonIds.has(moonId)) continue;
      this.labelStarts.delete(moonId);
      this.previousPositions.delete(moonId);
      this.previousSides.delete(moonId);
    }
  }
}

function projectMoon(mesh: THREE.Object3D, camera: THREE.Camera, viewport: DOMRect): MoonScreenPosition | null {
  const projected = mesh.getWorldPosition(new THREE.Vector3()).project(camera);
  if (projected.z < -1 || projected.z > 1) return null;
  return {
    x: roundToPixel((projected.x + 1) * viewport.width / 2),
    y: roundToPixel((1 - projected.y) * viewport.height / 2),
  };
}

function resolvePreferredSide(previous: MoonScreenPosition | undefined, current: MoonScreenPosition,
  previousSide: 'left' | 'right' | undefined): 'left' | 'right' {
  if (!previous) return previousSide ?? 'right';
  const horizontalMovement = current.x - previous.x;
  if (Math.abs(horizontalMovement) < MOVEMENT_DIRECTION_EPSILON_PX) return previousSide ?? 'right';
  return horizontalMovement > 0 ? 'left' : 'right';
}

function resolveTooltipSide(preferredSide: 'left' | 'right', moonX: number,
  tooltipWidth: number, viewportWidth: number): 'left' | 'right' {
  const rightFits = moonX + TOOLTIP_GAP_PX + tooltipWidth <= viewportWidth - TOOLTIP_MARGIN_PX;
  const leftFits = moonX - TOOLTIP_GAP_PX - tooltipWidth >= TOOLTIP_MARGIN_PX;
  if (preferredSide === 'right' && rightFits || !leftFits) return 'right';
  if (preferredSide === 'left' && leftFits || !rightFits) return 'left';
  return preferredSide;
}

function resolveTooltipX(side: 'left' | 'right', moonX: number,
  tooltipWidth: number, viewportWidth: number): number {
  const desiredX = side === 'left'
    ? moonX - TOOLTIP_GAP_PX - tooltipWidth
    : moonX + TOOLTIP_GAP_PX;
  return roundToPixel(clamp(desiredX, TOOLTIP_MARGIN_PX,
    viewportWidth - tooltipWidth - TOOLTIP_MARGIN_PX));
}

function resolveTooltipY(moonY: number, viewportHeight: number): number {
  const aboveMoon = moonY - TOOLTIP_HEIGHT_PX - TOOLTIP_VERTICAL_GAP_PX;
  const belowMoon = moonY + TOOLTIP_VERTICAL_GAP_PX;
  const desiredY = aboveMoon >= TOOLTIP_MARGIN_PX ? aboveMoon : belowMoon;
  return roundToPixel(clamp(desiredY, TOOLTIP_MARGIN_PX,
    viewportHeight - TOOLTIP_HEIGHT_PX - TOOLTIP_MARGIN_PX));
}

function estimateTooltipWidth(label: string): number {
  return label.length * TOOLTIP_CHARACTER_WIDTH_PX + TOOLTIP_HORIZONTAL_PADDING_PX;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function roundToPixel(value: number): number {
  return Math.round(value / POSITION_SNAP_PX) * POSITION_SNAP_PX;
}
