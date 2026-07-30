import type { ResearchLayoutData, ResearchPixelPoint } from '@app/core/models';
import { axialToPixel } from '@app/shared/utils/hex-grid.utils';
import type { ResearchMapLine, ResearchMapNode } from '../research-hub-view.model';

export interface ResearchMapBounds {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
}

export interface ResearchRegionMarker {
  readonly id: string;
  readonly displayName: string;
  readonly iconPath: string;
  readonly x: number;
  readonly y: number;
}

export function buildRegionMarkers(layout: ResearchLayoutData): ResearchRegionMarker[] {
  return layout.regions.map((region) => {
    const point = axialToPixel(region.anchor.q, region.anchor.r, layout.hexSize, layout.hexGap);
    return {
      id: region.id,
      displayName: region.displayName,
      iconPath: `/assets/svg/planets/${region.displayName.toLowerCase()}.svg`,
      x: point.x,
      y: point.y,
    };
  });
}

export function boundsFor(nodes: readonly ResearchMapNode[]): ResearchMapBounds {
  if (nodes.length === 0) return { minX: -400, minY: -300, width: 800, height: 600 };
  const padding = 180;
  const xs = nodes.map((node) => node.x);
  const ys = nodes.map((node) => node.y);
  const minX = Math.min(...xs) - padding;
  const maxX = Math.max(...xs) + padding;
  const minY = Math.min(...ys) - padding;
  const maxY = Math.max(...ys) + padding;
  return { minX, minY, width: maxX - minX, height: maxY - minY };
}

export function pathForLine(line: ResearchMapLine): string {
  const dx = line.toX - line.fromX;
  const dy = line.toY - line.fromY;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return `M ${line.fromX} ${line.fromY} L ${line.toX} ${line.toY}`;

  const bend = line.kind === 'transfer' ? 0.18 : line.kind === 'spillover' ? 0.12 : 0.05;
  const direction = line.kind === 'transfer' ? -1 : 1;
  const controlX = (line.fromX + line.toX) / 2 + (-dy / distance) * distance * bend * direction;
  const controlY = (line.fromY + line.toY) / 2 + (dx / distance) * distance * bend * direction;
  return `M ${line.fromX} ${line.fromY} Q ${controlX} ${controlY} ${line.toX} ${line.toY}`;
}

export function classForLine(line: ResearchMapLine, selectedId: string | null): string {
  const focused = selectedId === line.fromNodeId || selectedId === line.toNodeId;
  const distance = Math.hypot(line.toX - line.fromX, line.toY - line.fromY);
  return [
    'research-hex-map__line',
    `research-hex-map__line--${line.kind}`,
    focused ? 'research-hex-map__line--focused' : '',
    !focused && line.kind !== 'prerequisite' ? 'research-hex-map__line--contextual' : '',
    !focused && distance > 700 ? 'research-hex-map__line--long' : '',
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
