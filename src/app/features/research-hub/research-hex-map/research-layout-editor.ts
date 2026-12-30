import { computed, signal } from '@angular/core';
import type { ResearchLayoutData, ResearchPixelPoint } from '@app/core/models';
import { pixelToAxial } from '@app/shared/utils/hex-grid.utils';
import type { ResearchMapNode } from '../research-hub-view.model';
import { viewportPointerScale } from './research-map-geometry';

interface NodeDragState {
  readonly pointerId: number;
  readonly nodeId: string;
  readonly startClientX: number;
  readonly startClientY: number;
  readonly startNodeX: number;
  readonly startNodeY: number;
  readonly scale: ResearchPixelPoint;
}

export class ResearchHubLayoutEditor {
  readonly isEditing = signal(false);
  readonly overrides = signal<ReadonlyMap<string, ResearchPixelPoint>>(new Map());
  readonly hasChanges = computed(() => this.overrides().size > 0);
  private dragState: NodeDragState | null = null;

  toggle(): void {
    this.isEditing.update((enabled) => !enabled);
  }

  reset(): void {
    this.overrides.set(new Map());
  }

  beginNodeDrag(event: PointerEvent, node: ResearchMapNode, viewport: HTMLElement): boolean {
    if (!this.isEditing() || this.dragState || !event.isPrimary || event.button !== 0) return false;
    event.preventDefault();
    event.stopPropagation();
    viewport.setPointerCapture(event.pointerId);
    this.dragState = {
      pointerId: event.pointerId,
      nodeId: node.entry.node.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startNodeX: node.x,
      startNodeY: node.y,
      scale: viewportPointerScale(viewport),
    };
    return true;
  }

  moveNode(event: PointerEvent, zoom: number): boolean {
    const drag = this.dragState;
    if (!drag || drag.pointerId !== event.pointerId) return false;
    const point = {
      x: drag.startNodeX + (event.clientX - drag.startClientX) * drag.scale.x / zoom,
      y: drag.startNodeY + (event.clientY - drag.startClientY) * drag.scale.y / zoom,
    };
    this.overrides.update((current) => new Map(current).set(drag.nodeId, point));
    return true;
  }

  endNodeDrag(event: PointerEvent, viewport: HTMLElement): boolean {
    if (this.dragState?.pointerId !== event.pointerId) return false;
    this.cancelDrag(viewport);
    return true;
  }

  cancelDrag(viewport: HTMLElement): void {
    const pointerId = this.dragState?.pointerId;
    this.dragState = null;
    if (pointerId !== undefined && viewport.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId);
  }

  export(documentRef: Document, layout: ResearchLayoutData): void {
    const exported = buildExportLayout(layout, this.overrides());
    const blob = new Blob([`${JSON.stringify(exported, null, 2)}\n`], { type: 'application/json' });
    const urlApi = documentRef.defaultView?.URL ?? URL;
    const url = urlApi.createObjectURL(blob);
    const anchor = documentRef.createElement('a');
    anchor.href = url;
    anchor.download = 'research-layout.json';
    anchor.click();
    urlApi.revokeObjectURL(url);
  }
}

export function buildExportLayout(
  layout: ResearchLayoutData,
  overrides: ReadonlyMap<string, ResearchPixelPoint>
): ResearchLayoutData {
  return {
    ...layout,
    clusters: layout.clusters.map(cluster => ({ ...cluster, anchor: { ...cluster.anchor } })),
    bands: layout.bands.map(band => ({ ...band })),
    nodes: layout.nodes.map((node) => {
      const point = overrides.get(node.nodeId);
      if (!point) return { ...node };
      const axial = pixelToAxial(point.x, point.y, layout.hexSize, layout.hexGap);
      return { ...node, q: roundLayoutValue(axial.q), r: roundLayoutValue(axial.r) };
    }),
  };
}

function roundLayoutValue(value: number): number {
  return Math.round(value * 100) / 100;
}
