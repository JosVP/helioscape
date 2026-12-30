import type { ResearchLayoutData, ResearchPixelPoint } from '@app/core/models';
import { axialToPixel } from '@app/shared/utils/hex-grid.utils';
import type { ResearchMapLine, ResearchMapNode } from '../research-hub-view.model';

export interface ResearchMapBounds {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
}

export interface ResearchClusterMarker {
  readonly id: string;
  readonly displayName: string;
  readonly x: number;
  readonly y: number;
}

export interface ResearchViewportSize {
  readonly width: number;
  readonly height: number;
}

export function viewportPointerScale(viewport: HTMLElement): ResearchPixelPoint {
  const rect = viewport.getBoundingClientRect();
  return {
    x: rect.width && viewport.clientWidth ? viewport.clientWidth / rect.width : 1,
    y: rect.height && viewport.clientHeight ? viewport.clientHeight / rect.height : 1,
  };
}

export function zoomForBounds(bounds: ResearchMapBounds, viewport: ResearchViewportSize): number {
  const inset = 24;
  return Math.min(1.2, Math.max(inset, viewport.width - 2 * inset) / bounds.width,
    Math.max(inset, viewport.height - 2 * inset) / bounds.height);
}

export function buildClusterMarkers(layout: ResearchLayoutData): ResearchClusterMarker[] {
  return layout.clusters.map(({ id, displayName, anchor }) => ({
    id, displayName, ...axialToPixel(anchor.q, anchor.r, layout.hexSize, layout.hexGap),
  }));
}

export function buildBandMarkers(layout: ResearchLayoutData) {
  return layout.bands.map(band => ({ ...band, y: axialToPixel(0, band.startR, layout.hexSize, layout.hexGap).y }));
}

export function framingBounds(nodes: readonly ResearchMapNode[], markers: readonly ResearchClusterMarker[]): ResearchMapBounds {
  const left = Math.min(...nodes.map(node => node.x - tileHalfWidth(node)), ...markers.map(marker => marker.x - 138));
  const right = Math.max(...nodes.map(node => node.x + tileHalfWidth(node)), ...markers.map(marker => marker.x + 138));
  const top = Math.min(...nodes.map(node => node.y - (node.isKeystone ? 81 : 51)), ...markers.map(marker => marker.y - 22));
  const bottom = Math.max(...nodes.map(node => node.y + (node.isKeystone ? 81 : 51)), ...markers.map(marker => marker.y + 22));
  return Number.isFinite(left) ? { minX: left, minY: top, width: right - left, height: bottom - top }
    : { minX: -400, minY: -300, width: 800, height: 600 };
}

function tileHalfWidth(node: ResearchMapNode): number {
  return node.isKeystone ? 92 : 58;
}

export function pathForLine(line: ResearchMapLine, withArrow: boolean): string {
  const dx = line.toX - line.fromX;
  const dy = line.toY - line.fromY;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return `M ${line.fromX} ${line.fromY} L ${line.toX} ${line.toY}`;

  const midX = (line.fromX + line.toX) / 2;
  const midY = (line.fromY + line.toY) / 2;
  const bend = line.kind === 'influence' ? -0.15 : line.kind === 'world' ? 0.14 : 0.05;
  const controlX = midX - dy * bend;
  const controlY = midY + dx * bend;
  if (!withArrow) return `M ${line.fromX} ${line.fromY} Q ${controlX} ${controlY} ${line.toX} ${line.toY}`;
  // Split the curve at its midpoint so the arrow stays visible between tiles.
  return `M ${line.fromX} ${line.fromY} Q ${(line.fromX + controlX) / 2} ${(line.fromY + controlY) / 2} ` +
    `${(midX + controlX) / 2} ${(midY + controlY) / 2} T ${line.toX} ${line.toY}`;
}

export function classForLine(line: ResearchMapLine, selectedId: string | null, focused: boolean): string {
  return [
    'research-hex-map__line',
    `research-hex-map__line--${line.kind}`,
    focused ? 'research-hex-map__line--focused' : '',
    focused && selectedId === line.fromNodeId ? 'research-hex-map__line--downstream' : '',
    !focused && selectedId ? 'research-hex-map__line--contextual' : '',
  ].filter(Boolean).join(' ');
}

export function applyNodeOverrides(
  nodes: readonly ResearchMapNode[],
  overrides: ReadonlyMap<string, ResearchPixelPoint>
): ResearchMapNode[] {
  return nodes.map((node) => {
    const point = overrides.get(node.entry.node.id);
    return point ? { ...node, x: point.x, y: point.y } : node;
  });
}

export function applyLinePositions(
  lines: readonly ResearchMapLine[],
  nodes: readonly ResearchMapNode[]
): ResearchMapLine[] {
  const byId = new Map(nodes.map((node) => [node.entry.node.id, node]));
  return lines.map((line) => {
    const source = byId.get(line.fromNodeId);
    const target = byId.get(line.toNodeId);
    if (!source || !target) return line;
    return {
      ...line,
      fromX: source.x,
      fromY: source.y,
      toX: target.x,
      toY: target.y,
    };
  });
}
